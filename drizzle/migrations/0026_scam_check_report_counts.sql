CREATE OR REPLACE FUNCTION public.scam_check(_phone text DEFAULT NULL, _listing uuid DEFAULT NULL)
RETURNS TABLE (reports integer, top_reason text, removed boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _owner uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to use Scam Check' USING ERRCODE = '42501';
  END IF;

  IF _listing IS NOT NULL THEN
    RETURN QUERY
    WITH hits AS (
      SELECT r.reporter_id, r.reason FROM public.reports r
      WHERE r.target_type = 'listing' AND r.target_id = _listing AND r.status <> 'dismissed'
    )
    SELECT
      (SELECT count(DISTINCT h.reporter_id)::integer FROM hits h),
      (SELECT h.reason FROM hits h GROUP BY h.reason ORDER BY count(*) DESC, h.reason LIMIT 1),
      EXISTS (SELECT 1 FROM public.listings l WHERE l.id = _listing AND l.status = 'rejected');
    RETURN;
  END IF;

  SELECT p.id INTO _owner FROM public.profiles p WHERE p.phone = _phone;
  IF _owner IS NULL THEN
    RETURN QUERY SELECT 0, NULL::text, false;
    RETURN;
  END IF;

  RETURN QUERY
  WITH hits AS (
    SELECT r.reporter_id, r.reason FROM public.reports r
    WHERE r.status <> 'dismissed' AND r.reporter_id <> _owner AND (
      (r.target_type = 'user' AND r.target_id = _owner)
      OR (r.target_type = 'listing' AND r.target_id IN (SELECT l.id FROM public.listings l WHERE l.owner_id = _owner))
      OR (r.target_type = 'message' AND r.target_id IN (SELECT m.id FROM public.messages m WHERE m.sender_id = _owner))
    )
  )
  SELECT
    (SELECT count(DISTINCT h.reporter_id)::integer FROM hits h),
    (SELECT h.reason FROM hits h GROUP BY h.reason ORDER BY count(*) DESC, h.reason LIMIT 1),
    EXISTS (SELECT 1 FROM public.listings l WHERE l.owner_id = _owner AND l.status = 'rejected');
END;
$$;

REVOKE ALL ON FUNCTION public.scam_check(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.scam_check(text, uuid) TO authenticated, service_role;