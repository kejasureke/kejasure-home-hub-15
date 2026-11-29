-- Run in a privileged migration session after setting kejasure.test_user to a temporary auth user.
-- The inner subtransaction rolls back every fixture, even on success.
DO $tests$
DECLARE _user uuid := current_setting('kejasure.test_user')::uuid;
BEGIN
  BEGIN
PERFORM set_config('workspace.test_user', _user, true);
PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', _user, 'role', 'authenticated')::text, true);
PERFORM set_config('request.jwt.claim.sub', _user, true);
PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
PERFORM set_config('workspace.listing_one', gen_random_uuid()::text, true);
PERFORM set_config('workspace.listing_two', gen_random_uuid()::text, true);
PERFORM set_config('workspace.subscription', gen_random_uuid()::text, true);
DELETE FROM public.subscriptions WHERE user_id=_user;
DELETE FROM public.user_roles WHERE user_id=_user;
INSERT INTO public.user_roles(user_id,role) VALUES (_user,'agency');
INSERT INTO public.listings(id,owner_id,segment,title,price_kes,price_unit,status) VALUES
 (current_setting('workspace.listing_one')::uuid, _user, 'rental', 'Plan enforcement test one', 50000, 'month', 'draft'),
 (current_setting('workspace.listing_two')::uuid, _user, 'rental', 'Plan enforcement test two', 60000, 'month', 'draft');
DECLARE _ids uuid[]:=ARRAY[current_setting('workspace.listing_one')::uuid,current_setting('workspace.listing_two')::uuid];
BEGIN
  IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Free account unlocked'; END IF;
  BEGIN PERFORM public.desktop_workspace_access('landlord'); RAISE EXCEPTION 'Forged provider role unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.desktop_workspace_calendar('agency'); RAISE EXCEPTION 'Free calendar unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.desktop_workspace_report('agency'); RAISE EXCEPTION 'Free report unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.desktop_workspace_edit('agency',_ids,'{"price_kes":55000}'); RAISE EXCEPTION 'Free bulk RPC unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE public.listings SET price_kes=55000 WHERE id=ANY(_ids); RAISE EXCEPTION 'Direct unpaid bulk update unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT sum(price_kes) FROM public.listings WHERE id=ANY(_ids))<>110000 THEN RAISE EXCEPTION 'Denied update partially saved'; END IF;
  PERFORM public.desktop_workspace_edit('agency',_ids[1:1],'{"price_kes":51000}');
  IF (SELECT price_kes FROM public.listings WHERE id=_ids[1])<>51000 THEN RAISE EXCEPTION 'Basic single edit failed'; END IF;
END;
INSERT INTO public.subscriptions(id,user_id,plan_id,status,starts_at,ends_at)
SELECT current_setting('workspace.subscription')::uuid, _user, id, 'active', now()-interval '1 day', now()+interval '1 day'
FROM public.subscription_plans WHERE role='agency' AND tier='Growth' AND active;
BEGIN
  IF public.desktop_workspace_access('agency')<>'paid' THEN RAISE EXCEPTION 'Growth tools locked'; END IF;
  PERFORM public.desktop_workspace_calendar('agency');
  PERFORM public.desktop_workspace_report('agency','30');
  BEGIN PERFORM public.desktop_workspace_report('agency','30',NULL,true); RAISE EXCEPTION 'Growth export unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.desktop_workspace_report('agency','30',ARRAY[current_setting('workspace.listing_one')::uuid],false); RAISE EXCEPTION 'Growth comparison unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END;
UPDATE public.subscriptions SET plan_id=(SELECT id FROM public.subscription_plans WHERE role='agency' AND tier='Enterprise' AND active) WHERE id=current_setting('workspace.subscription')::uuid;
DECLARE _ids uuid[]:=ARRAY[current_setting('workspace.listing_one')::uuid,current_setting('workspace.listing_two')::uuid];
BEGIN
  IF public.desktop_workspace_access('agency')<>'advanced' THEN RAISE EXCEPTION 'Enterprise tools locked'; END IF;
  PERFORM public.desktop_workspace_edit('agency',_ids,'{"price_kes":55000,"description":"Saved by verified plan"}');
  IF (SELECT count(*) FROM public.listings WHERE id=ANY(_ids) AND price_kes=55000 AND description='Saved by verified plan')<>2 THEN RAISE EXCEPTION 'Advanced edit did not read back'; END IF;
  IF jsonb_array_length(public.desktop_workspace_report('agency','all',_ids,true))<>2 THEN RAISE EXCEPTION 'Advanced CSV rows missing'; END IF;
  BEGIN PERFORM public.desktop_workspace_edit('agency',_ids,'{"status":"active"}'); RAISE EXCEPTION 'Unsupported bulk field allowed'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
END;
UPDATE public.subscriptions SET ends_at=now() WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN
  IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Expiry boundary unlocked'; END IF;
  BEGIN PERFORM public.desktop_workspace_report('agency','all',NULL,true); RAISE EXCEPTION 'Expired CSV unlocked'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END;
UPDATE public.subscriptions SET starts_at=now()+interval '1 day',ends_at=now()+interval '2 days' WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Future plan unlocked'; END IF; END;
UPDATE public.subscriptions SET starts_at=NULL,ends_at=NULL WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Missing expiry unlocked'; END IF; END;
UPDATE public.subscriptions SET starts_at=now()-interval '1 day',ends_at=now()+interval '1 day',status='cancelled' WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Cancelled plan unlocked'; END IF; END;
UPDATE public.subscriptions SET status='active',plan_id=(SELECT id FROM public.subscription_plans WHERE role='landlord' AND tier='Premium' AND active) WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Different-role plan unlocked'; END IF; END;
UPDATE public.subscriptions SET plan_id=(SELECT id FROM public.subscription_plans WHERE role='agency' AND tier='Starter' AND NOT active) WHERE id=current_setting('workspace.subscription')::uuid;
BEGIN IF public.desktop_workspace_access('agency')<>'free' THEN RAISE EXCEPTION 'Retired plan unlocked'; END IF; END;
BEGIN
  IF has_function_privilege('anon','public.desktop_workspace_snapshot(text)','EXECUTE') THEN RAISE EXCEPTION 'Anonymous snapshot access allowed'; END IF;
  IF has_function_privilege('anon','public.desktop_workspace_edit(text,uuid[],jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Anonymous edit access allowed'; END IF;
END;

    RAISE EXCEPTION 'All desktop entitlement checks passed; roll back fixtures' USING ERRCODE='ZX001';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'Desktop entitlement checks passed; fixtures rolled back.';
  END;
END $tests$;
