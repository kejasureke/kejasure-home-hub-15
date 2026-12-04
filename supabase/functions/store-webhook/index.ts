import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

// RevenueCat webhook for App Store / Google Play purchases made in the Despia app.
// Caller is verified by the shared Authorization secret set in RevenueCat.
// Prices and lengths come only from public.store_products, never from the request.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b)
  if (x.length !== y.length) return false
  let d = 0
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]
  return d === 0
}

// Android ids arrive as "subscriptionId:basePlanId"; our catalog keys on the first part.
const baseProduct = (id?: string | null) => (id ?? '').split(':')[0].trim().toLowerCase()

const GRANT = ['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'SUBSCRIPTION_EXTENDED', 'NON_RENEWING_PURCHASE', 'TEMPORARY_ENTITLEMENT', 'REFUND_REVERSED']
const REVOKE = ['EXPIRATION', 'REFUND']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET')
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  if (!secret || !(safeEqual(auth, secret) || safeEqual(token, secret))) return json({ error: 'Unauthorized' }, 401)

  const body = await req.json().catch(() => null)
  const ev = body?.event
  if (!ev?.id || !ev?.type) return json({ error: 'Invalid body' }, 400)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const checked = async (query: any) => {
    const result = await query;
    if (result.error) throw result.error;
    return result;
  };
  let processingEvent: string | null = null;
  try {
  const ids: string[] = [ev.app_user_id, ev.original_app_user_id, ...(Array.isArray(ev.aliases) ? ev.aliases : [])]
  const userId = ids.find((v) => typeof v === 'string' && UUID.test(v)) ?? null
  const productId = baseProduct(ev.type === 'PRODUCT_CHANGE' ? (ev.new_product_id ?? ev.product_id) : ev.product_id)

  // Idempotency: one row per RevenueCat event id.
  const { error: dupErr } = await admin.from('store_events').insert({
    event_id: String(ev.id).slice(0, 200), event_type: String(ev.type).slice(0, 60), user_id: userId,
    product_id: productId || null, environment: ev.environment ?? null, payload: body,
  })
  if (dupErr) {
    if (dupErr.code !== '23505') throw dupErr;
    const { data: previous } = await checked(admin.from('store_events').select('result').eq('event_id', String(ev.id).slice(0, 200)).single());
    if (previous?.result) return json({ ok: true, duplicate: true });
    return json({ error: 'Event processing is still pending; retry later' }, 503);
  }
  processingEvent = String(ev.id).slice(0, 200);
  const finish = async (result: string) => {
    await checked(admin.from('store_events').update({ result }).eq('event_id', String(ev.id).slice(0, 200)))
    return json({ ok: true, result })
  }

  if (!userId) return await finish('no_user')
  const { data: product } = await checked(admin.from('store_products').select('*').eq('product_id', productId).eq('active', true).maybeSingle())
  if (!product) return await finish('unknown_product')
  if (product.role === 'tenant') return await finish('tenant_purchases_not_supported')

  if (!['APP_STORE', 'PLAY_STORE'].includes(ev.store)) return await finish('unsupported_store');
  if (!ev.transaction_id) return await finish('missing_transaction');
  const store = ev.store === 'PLAY_STORE' ? 'play_store' : ev.store === 'APP_STORE' ? 'app_store' : String(ev.store ?? '').toLowerCase() || null
  const tx = ev.transaction_id ? String(ev.transaction_id) : null
  const origTx = ev.original_transaction_id ? String(ev.original_transaction_id) : tx
  const now = Date.now()
  const startsAt = new Date(Number(ev.purchased_at_ms) || now)
  const endsAt = new Date(Number(ev.expiration_at_ms) || startsAt.getTime() + product.duration_days * 86400000)

  if (product.kind === 'subscription') {
    if (REVOKE.includes(ev.type)) {
      await checked(admin.from('subscriptions').update({ status: ev.type === 'REFUND' ? 'cancelled' : 'expired', ends_at: new Date().toISOString() })
        .eq('user_id', userId).eq('store_original_transaction_id', origTx).eq('status', 'active'))
      return await finish('revoked')
    }
    if (!GRANT.includes(ev.type)) return await finish('ignored')
    if (endsAt.getTime() <= now) return await finish('already_expired')

    const { data: existing } = await checked(admin.from('subscriptions').select('id')
      .eq('user_id', userId).eq('store_original_transaction_id', origTx).order('created_at', { ascending: false }).limit(1).maybeSingle())
    // Only one active plan per account.
    let q = admin.from('subscriptions').update({ status: 'expired' }).eq('user_id', userId).eq('status', 'active')
    if (existing) q = q.neq('id', existing.id)
    await checked(q)
    const row = { plan_id: product.plan_id, status: 'active', starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), store, store_transaction_id: tx }
    if (existing) await checked(admin.from('subscriptions').update(row).eq('id', existing.id))
    else await checked(admin.from('subscriptions').insert({ ...row, user_id: userId, store_original_transaction_id: origTx }))

    if (ev.type === 'INITIAL_PURCHASE' || ev.type === 'PRODUCT_CHANGE') {
      await checked(admin.from('notifications').insert({ user_id: userId, type: 'payment', title: 'Plan activated', body: 'Your plan is now active.', deep_link: '/settings/subscription' }))
    }
    return await finish('subscription_active')
  }

  // Boosts: one-time purchases tied to the listing the user chose just before buying.
  if (REVOKE.includes(ev.type)) {
    if (tx) {
      const { data: bp } = await admin.from('boost_purchases').select('listing_id').eq('store_transaction_id', tx).maybeSingle()
      if (bp) {
        await checked(admin.from('boost_purchases').update({ expires_at: new Date().toISOString() }).eq('store_transaction_id', tx))
        await checked(admin.from('listings').update({ boost_expires_at: null, boost_kind: null }).eq('id', bp.listing_id))
      }
    }
    return await finish('boost_revoked')
  }
  if (!['NON_RENEWING_PURCHASE', 'INITIAL_PURCHASE'].includes(ev.type)) return await finish('ignored')

  if (tx) {
    const { data: previousBoost } = await checked(admin.from('boost_purchases').select('listing_id, expires_at').eq('user_id', userId).eq('store_transaction_id', tx).maybeSingle());
    if (previousBoost) {
      await checked(admin.from('listings').update({ boost_expires_at: previousBoost.expires_at, boost_kind: product.boost_kind }).eq('id', previousBoost.listing_id));
      return await finish('boost_active');
    }
  }

  const { data: intent } = await checked(admin.from('store_boost_intents').select('id, listing_id')
    .eq('user_id', userId).eq('product_id', product.product_id).is('consumed_at', null)
    .gte('created_at', new Date(now - 24 * 3600000).toISOString())
    .order('created_at', { ascending: false }).limit(1).maybeSingle())
  if (!intent) return await finish('no_listing_intent')
  const { data: claimed } = await checked(admin.from('store_boost_intents').update({ consumed_at: new Date().toISOString() })
    .eq('id', intent.id).is('consumed_at', null).select('id'))
  if (!claimed?.length) return await finish('intent_taken')

  const boostEnds = new Date(now + product.duration_days * 86400000)
  const { error: bpErr } = await admin.from('boost_purchases').insert({
    listing_id: intent.listing_id, user_id: userId, package: product.boost_name, price_kes: 0,
    starts_at: new Date(now).toISOString(), expires_at: boostEnds.toISOString(), store, store_transaction_id: tx,
  })
  if (bpErr) {
    if (bpErr.code !== '23505') {
      await checked(admin.from('store_boost_intents').update({ consumed_at: null }).eq('id', intent.id));
      throw bpErr;
    }
  }
  await checked(admin.from('listings').update({ boost_expires_at: boostEnds.toISOString(), boost_kind: product.boost_kind }).eq('id', intent.listing_id))
  await checked(admin.from('notifications').insert({ user_id: userId, type: 'payment', title: 'Boost active', body: `${product.boost_name} is now live.`, deep_link: `/listing/${intent.listing_id}` }))
  return await finish('boost_active')
  } catch (error) {
    console.error('Store event processing failed');
    if (processingEvent) await admin.from('store_events').delete().eq('event_id', processingEvent).is('result', null);
    return json({ error: 'Purchase confirmation could not be saved; retry required' }, 503);
  }
})
