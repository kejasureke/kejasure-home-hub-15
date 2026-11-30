ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS availability_confirmed_at timestamptz DEFAULT now();
UPDATE public.listings SET availability_confirmed_at = updated_at WHERE availability_confirmed_at IS NULL;

CREATE OR REPLACE FUNCTION public.guard_availability_confirmation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.availability_confirmed_at IS NULL OR NEW.availability_confirmed_at > now() THEN
    NEW.availability_confirmed_at := now();
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status = 'active' AND OLD.status IS DISTINCT FROM 'active' THEN
    NEW.availability_confirmed_at := now();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS listings_guard_availability_confirmation ON public.listings;
CREATE TRIGGER listings_guard_availability_confirmation
BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.guard_availability_confirmation();

CREATE OR REPLACE FUNCTION public.provider_response_stats(_owner_ids uuid[])
RETURNS TABLE(owner_id uuid, answered integer, median_minutes integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH first_reply AS (
    SELECT b.host_id, b.created_at, min(e.created_at) AS replied_at
    FROM public.bookings b
    JOIN public.booking_events e ON e.booking_id = b.id
      AND e.event IN ('accepted', 'declined') AND e.actor_id = b.host_id
    WHERE b.host_id = ANY(_owner_ids[1:200])
      AND b.created_at > now() - interval '90 days'
    GROUP BY b.id, b.host_id, b.created_at
  )
  SELECT host_id, count(*)::int,
    round(percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM replied_at - created_at) / 60))::int
  FROM first_reply
  GROUP BY host_id
  HAVING count(*) >= 3
$$;

REVOKE ALL ON FUNCTION public.provider_response_stats(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provider_response_stats(uuid[]) TO anon, authenticated;