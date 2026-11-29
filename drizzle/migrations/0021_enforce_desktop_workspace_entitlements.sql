CREATE OR REPLACE FUNCTION public.desktop_workspace_access(_role text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _access text := 'free';
BEGIN
  IF auth.uid() IS NULL OR _role NOT IN ('landlord','agency','host','service_provider') OR NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role::text=_role) THEN
    RAISE EXCEPTION 'WORKSPACE_ACCESS_DENIED' USING ERRCODE='42501';
  END IF;
  SELECT CASE WHEN p.sort_order = (SELECT max(p2.sort_order) FROM public.subscription_plans p2 WHERE p2.role::text=_role AND p2.active AND p2.price_kes>0)
    AND (SELECT count(*) FROM public.subscription_plans p3 WHERE p3.role::text=_role AND p3.active AND p3.price_kes>0)>1 THEN 'advanced' ELSE 'paid' END INTO _access
  FROM public.subscriptions s JOIN public.subscription_plans p ON p.id=s.plan_id
  WHERE s.user_id=auth.uid() AND s.status='active' AND p.active AND p.role::text=_role AND p.price_kes>0
    AND (s.starts_at IS NULL OR s.starts_at<=now()) AND s.ends_at>now()
  ORDER BY p.sort_order DESC LIMIT 1;
  RETURN coalesce(_access,'free');
END $$;

CREATE OR REPLACE FUNCTION public.desktop_workspace_snapshot(_role text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _access text; _listings jsonb; _requests jsonb;
BEGIN
  _access := public.desktop_workspace_access(_role);
  SELECT coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.created_at DESC),'[]'::jsonb) INTO _listings FROM public.listings l
    WHERE l.owner_id=auth.uid() AND CASE WHEN _role IN ('landlord','agency') THEN l.segment IN ('rental','commercial','corporate') WHEN _role='host' THEN l.segment='short_stay' ELSE l.segment='service' END;
  SELECT coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) INTO _requests FROM public.my_incoming_requests() r WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(_listings) l WHERE l->>'id'=r.listing_id::text);
  RETURN jsonb_build_object('access',_access,'listings',_listings,'requests',_requests);
END $$;

CREATE OR REPLACE FUNCTION public.desktop_workspace_calendar(_role text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.desktop_workspace_access(_role)='free' THEN RAISE EXCEPTION 'WORKSPACE_PLAN_REQUIRED' USING ERRCODE='42501'; END IF;
  RETURN public.desktop_workspace_snapshot(_role)->'requests';
END $$;

CREATE OR REPLACE FUNCTION public.desktop_workspace_report(_role text, _period text DEFAULT '30', _ids uuid[] DEFAULT NULL, _export boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _access text; _cutoff timestamptz; _result jsonb;
BEGIN
  _access:=public.desktop_workspace_access(_role);
  IF _access='free' OR ((_export OR _ids IS NOT NULL) AND _access<>'advanced') THEN RAISE EXCEPTION 'WORKSPACE_PLAN_REQUIRED' USING ERRCODE='42501'; END IF;
  IF _period NOT IN ('7','30','all') OR _period IS NULL THEN RAISE EXCEPTION 'INVALID_REPORT_PERIOD' USING ERRCODE='22023'; END IF;
  _cutoff:=CASE WHEN _period='all' THEN '-infinity'::timestamptz ELSE now()-make_interval(days=>_period::integer) END;
  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.requests DESC),'[]'::jsonb) INTO _result FROM (
    SELECT jsonb_build_object('id',l.id,'title',l.title,'view_count',l.view_count) AS listing, count(b.id) AS requests, count(b.id) FILTER (WHERE b.status IN ('accepted','completed')) AS accepted
    FROM public.listings l LEFT JOIN public.bookings b ON b.listing_id=l.id AND b.host_id=auth.uid() AND b.created_at>=_cutoff
    WHERE l.owner_id=auth.uid() AND (_ids IS NULL OR l.id=ANY(_ids)) AND CASE WHEN _role IN ('landlord','agency') THEN l.segment IN ('rental','commercial','corporate') WHEN _role='host' THEN l.segment='short_stay' ELSE l.segment='service' END
    GROUP BY l.id
  ) r;
  RETURN _result;
END $$;

CREATE OR REPLACE FUNCTION public.desktop_workspace_edit(_role text, _ids uuid[], _patch jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _access text; _count integer; _changed integer; _result jsonb;
BEGIN
  _access:=public.desktop_workspace_access(_role);
  _count:=cardinality(_ids);
  IF coalesce(_count,0)=0 OR _count>1000 OR EXISTS (SELECT 1 FROM unnest(_ids) i WHERE i IS NULL) OR (SELECT count(DISTINCT i) FROM unnest(_ids) i)<>_count THEN RAISE EXCEPTION 'INVALID_LISTING_SELECTION' USING ERRCODE='22023'; END IF;
  IF _count>1 AND _access<>'advanced' THEN RAISE EXCEPTION 'WORKSPACE_PLAN_REQUIRED' USING ERRCODE='42501'; END IF;
  IF _patch IS NULL OR jsonb_typeof(_patch)<>'object' OR _patch='{}'::jsonb OR EXISTS (SELECT 1 FROM jsonb_object_keys(_patch) k WHERE k NOT IN ('price_kes','description')) THEN RAISE EXCEPTION 'INVALID_LISTING_PATCH' USING ERRCODE='22023'; END IF;
  IF _patch ? 'price_kes' AND (jsonb_typeof(_patch->'price_kes')<>'number' OR (_patch->>'price_kes')::numeric<0) THEN RAISE EXCEPTION 'INVALID_LISTING_PRICE' USING ERRCODE='22023'; END IF;
  IF _patch ? 'description' AND jsonb_typeof(_patch->'description')<>'string' THEN RAISE EXCEPTION 'INVALID_LISTING_DESCRIPTION' USING ERRCODE='22023'; END IF;
  PERFORM l.id FROM public.listings l WHERE l.id=ANY(_ids) ORDER BY l.id FOR UPDATE;
  SELECT count(*) INTO _changed FROM public.listings l WHERE l.id=ANY(_ids) AND l.owner_id=auth.uid() AND l.status<>'rejected' AND CASE WHEN _role IN ('landlord','agency') THEN l.segment IN ('rental','commercial','corporate') WHEN _role='host' THEN l.segment='short_stay' ELSE l.segment='service' END;
  IF _changed<>_count THEN RAISE EXCEPTION 'WORKSPACE_ACCESS_DENIED' USING ERRCODE='42501'; END IF;
  IF _count>1 AND _patch ? 'price_kes' AND (SELECT count(DISTINCT price_unit) FROM public.listings WHERE id=ANY(_ids))>1 THEN RAISE EXCEPTION 'MIXED_PRICE_UNITS' USING ERRCODE='22023'; END IF;
  WITH changed AS (UPDATE public.listings SET price_kes=CASE WHEN _patch ? 'price_kes' THEN (_patch->>'price_kes')::numeric ELSE price_kes END, description=CASE WHEN _patch ? 'description' THEN _patch->>'description' ELSE description END WHERE id=ANY(_ids) AND owner_id=auth.uid() RETURNING id)
  SELECT jsonb_agg(to_jsonb(changed)) INTO _result FROM changed;
  RETURN _result;
END $$;

CREATE OR REPLACE FUNCTION public.enforce_workspace_bulk_edit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _role text;
BEGIN
  IF auth.uid() IS NULL OR auth.role()='service_role' OR private.has_role(auth.uid(),'admin') THEN RETURN NULL; END IF;
  IF (SELECT count(*) FROM workspace_new n JOIN workspace_old o USING(id) WHERE n.price_kes IS DISTINCT FROM o.price_kes OR n.description IS DISTINCT FROM o.description)<=1 THEN RETURN NULL; END IF;
  FOR _role IN SELECT DISTINCT CASE WHEN n.segment='short_stay' THEN 'host' WHEN n.segment='service' THEN 'service_provider' WHEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role='agency') THEN 'agency' ELSE 'landlord' END
    FROM workspace_new n JOIN workspace_old o USING(id) WHERE n.price_kes IS DISTINCT FROM o.price_kes OR n.description IS DISTINCT FROM o.description
  LOOP
    IF public.desktop_workspace_access(_role)<>'advanced' THEN RAISE EXCEPTION 'WORKSPACE_PLAN_REQUIRED' USING ERRCODE='42501'; END IF;
  END LOOP;
  RETURN NULL;
END $$;
CREATE TRIGGER enforce_workspace_bulk_edit AFTER UPDATE ON public.listings REFERENCING OLD TABLE AS workspace_old NEW TABLE AS workspace_new FOR EACH STATEMENT EXECUTE FUNCTION public.enforce_workspace_bulk_edit();

REVOKE ALL ON FUNCTION public.desktop_workspace_access(text), public.desktop_workspace_snapshot(text), public.desktop_workspace_calendar(text), public.desktop_workspace_report(text,text,uuid[],boolean), public.desktop_workspace_edit(text,uuid[],jsonb), public.enforce_workspace_bulk_edit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.desktop_workspace_access(text), public.desktop_workspace_snapshot(text), public.desktop_workspace_calendar(text), public.desktop_workspace_report(text,text,uuid[],boolean), public.desktop_workspace_edit(text,uuid[],jsonb) TO authenticated, service_role;
