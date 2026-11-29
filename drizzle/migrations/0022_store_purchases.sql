CREATE TABLE public.store_products (
  product_id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('subscription','boost')),
  role app_role NOT NULL,
  plan_id uuid REFERENCES public.subscription_plans(id),
  boost_name text,
  boost_kind text CHECK (boost_kind IN ('silver','gold','hotdeal')),
  duration_days integer NOT NULL CHECK (duration_days > 0),
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.store_products TO anon, authenticated;
GRANT ALL ON public.store_products TO service_role;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read store products" ON public.store_products FOR SELECT USING (true);

INSERT INTO public.store_products (product_id, kind, role, plan_id, duration_days)
SELECT 'ks_' || p.role::text || '_' || lower(p.tier) || '_monthly', 'subscription', p.role, p.id, 30
FROM public.subscription_plans p
WHERE p.active AND p.price_kes > 0 AND p.role <> 'tenant';

INSERT INTO public.store_products (product_id, kind, role, boost_name, boost_kind, duration_days)
SELECT 'ks_boost_' || r.role || '_' || b.kind, 'boost', r.role::app_role,
  CASE WHEN b.kind = 'hotdeal' THEN (CASE WHEN r.role = 'service_provider' THEN 'Neighborhood Hot Offer' ELSE 'Neighborhood Hot Deal' END) ELSE b.name END,
  b.kind, b.days
FROM (VALUES ('landlord'),('agency'),('host'),('service_provider')) r(role)
CROSS JOIN (VALUES ('silver','Silver Boost',3),('gold','Gold Featured Slot',7),('hotdeal','',5)) b(kind,name,days);

CREATE TABLE public.store_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  user_id uuid,
  product_id text,
  environment text,
  payload jsonb NOT NULL,
  result text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.store_events TO service_role;
ALTER TABLE public.store_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.store_boost_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.store_products(product_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  consumed_at timestamptz
);
GRANT SELECT ON public.store_boost_intents TO authenticated;
GRANT ALL ON public.store_boost_intents TO service_role;
ALTER TABLE public.store_boost_intents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own boost intents" ON public.store_boost_intents FOR SELECT TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.subscriptions ADD COLUMN store text, ADD COLUMN store_original_transaction_id text, ADD COLUMN store_transaction_id text;
ALTER TABLE public.boost_purchases ADD COLUMN store text, ADD COLUMN store_transaction_id text;
CREATE UNIQUE INDEX boost_purchases_store_tx ON public.boost_purchases(store_transaction_id) WHERE store_transaction_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.start_store_boost(_listing_id uuid, _product_id text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _p public.store_products; _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED' USING ERRCODE = '42501'; END IF;
  SELECT * INTO _p FROM public.store_products WHERE product_id = _product_id AND kind = 'boost' AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_PRODUCT' USING ERRCODE = '22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.listings WHERE id = _listing_id AND owner_id = auth.uid() AND status = 'active') THEN
    RAISE EXCEPTION 'LISTING_NOT_OWNED' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.store_boost_intents(user_id, listing_id, product_id) VALUES (auth.uid(), _listing_id, _product_id) RETURNING id INTO _id;
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.start_store_boost(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_store_boost(uuid, text) TO authenticated;