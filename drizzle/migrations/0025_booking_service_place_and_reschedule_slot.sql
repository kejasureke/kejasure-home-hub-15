ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS service_place text;

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_service_place_len;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_service_place_len
  CHECK (service_place IS NULL OR char_length(service_place) <= 120);

CREATE OR REPLACE FUNCTION public.enforce_booking_rules()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _pending int; _uid uuid := auth.uid(); _l record; _taken int; _cap int;
  _system boolean := coalesce(current_setting('kejasure.system_close', true), '') = 'on';
BEGIN
  IF tg_op = 'INSERT' THEN
    IF new.guest_id = new.host_id THEN
      RAISE EXCEPTION 'You cannot book your own listing';
    END IF;
    new.status := 'requested';
    new.close_reason := NULL;
    IF new.type = 'service' THEN
      new.service_place := nullif(btrim(coalesce(new.service_place, '')), '');
    ELSE
      new.service_place := NULL;
    END IF;
    PERFORM public.expire_stale_bookings();
    SELECT id, owner_id, status, job_capacity INTO _l FROM listings WHERE id = new.listing_id;
    IF _l.id IS NULL OR _l.status <> 'active' THEN
      RAISE EXCEPTION 'LISTING_TAKEN: This listing is no longer available.';
    END IF;
    IF EXISTS (SELECT 1 FROM bookings b WHERE b.guest_id = new.guest_id AND b.listing_id = new.listing_id AND b.status = 'requested') THEN
      RAISE EXCEPTION 'ALREADY_REQUESTED: You already have a waiting request here.';
    END IF;
    SELECT count(*) INTO _pending FROM bookings WHERE guest_id = new.guest_id AND status = 'requested';
    IF _pending >= 3 THEN
      RAISE EXCEPTION 'You already have 3 pending requests. Wait for a reply or cancel one first.';
    END IF;
    new.slot_at := NULL;
    IF new.type IN ('service', 'viewing') AND new.check_in IS NOT NULL AND new.message ~ '^Preferred time: ' THEN
      BEGIN
        new.slot_at := ((new.check_in::text || ' ' || substring(new.message FROM '^Preferred time: (.+)$'))::timestamp) AT TIME ZONE 'Africa/Nairobi';
      EXCEPTION WHEN others THEN
        new.slot_at := NULL;
      END;
    END IF;
    IF new.type = 'short_stay' THEN
      IF new.check_in IS NULL OR new.check_out IS NULL OR new.check_out <= new.check_in THEN
        RAISE EXCEPTION 'Pick a check-in and check-out date.';
      END IF;
      IF EXISTS (SELECT 1 FROM bookings b WHERE b.listing_id = new.listing_id AND b.type = 'short_stay'
                 AND b.status IN ('accepted','completed')
                 AND daterange(b.check_in, coalesce(b.check_out, b.check_in + 1)) && daterange(new.check_in, new.check_out)) THEN
        RAISE EXCEPTION 'DATES_TAKEN: Those nights are already booked. Pick other dates.';
      END IF;
    END IF;
    IF new.type = 'service' AND new.slot_at IS NOT NULL THEN
      SELECT count(*) INTO _taken FROM bookings b WHERE b.host_id = new.host_id AND b.type = 'service'
        AND b.status IN ('accepted','completed') AND b.slot_at = new.slot_at;
      IF _taken >= coalesce(_l.job_capacity, 1) THEN
        RAISE EXCEPTION 'SLOT_FULL: This provider is fully booked at that time. Pick another time or try another provider.';
      END IF;
    END IF;
    RETURN new;
  END IF;

  IF new.guest_id <> old.guest_id OR new.host_id <> old.host_id OR new.listing_id <> old.listing_id
     OR new.type <> old.type THEN
    RAISE EXCEPTION 'Booking parties cannot be changed';
  END IF;
  IF _system THEN
    IF old.status = 'requested' AND new.status = 'declined' THEN
      RETURN new;
    END IF;
    RAISE EXCEPTION 'Invalid booking status change';
  END IF;
  new.close_reason := old.close_reason;
  new.service_place := old.service_place;
  new.slot_at := old.slot_at;

  IF _uid = old.guest_id AND old.status = 'requested' AND new.status = 'requested' THEN
    IF old.type IN ('service', 'viewing') AND (new.check_in IS DISTINCT FROM old.check_in OR new.message IS DISTINCT FROM old.message) THEN
      new.slot_at := NULL;
      IF new.check_in IS NOT NULL AND new.message ~ '^Preferred time: ' THEN
        BEGIN
          new.slot_at := ((new.check_in::text || ' ' || substring(new.message FROM '^Preferred time: (.+)$'))::timestamp) AT TIME ZONE 'Africa/Nairobi';
        EXCEPTION WHEN others THEN
          new.slot_at := NULL;
        END;
      END IF;
      IF old.type = 'service' AND new.slot_at IS NOT NULL THEN
        SELECT count(*) INTO _taken FROM bookings b WHERE b.host_id = old.host_id AND b.type = 'service'
          AND b.id <> old.id AND b.status IN ('accepted','completed') AND b.slot_at = new.slot_at;
        SELECT coalesce(job_capacity, 1) INTO _cap FROM listings WHERE id = old.listing_id;
        IF _taken >= coalesce(_cap, 1) THEN
          RAISE EXCEPTION 'SLOT_FULL: This provider is fully booked at that time. Pick another time or try another provider.';
        END IF;
      END IF;
    ELSIF old.type = 'short_stay' AND (new.check_in IS DISTINCT FROM old.check_in OR new.check_out IS DISTINCT FROM old.check_out) THEN
      IF new.check_in IS NULL OR new.check_out IS NULL OR new.check_out <= new.check_in THEN
        RAISE EXCEPTION 'Pick a check-in and check-out date.';
      END IF;
      IF EXISTS (SELECT 1 FROM bookings b WHERE b.listing_id = old.listing_id AND b.id <> old.id AND b.type = 'short_stay'
                 AND b.status IN ('accepted','completed')
                 AND daterange(b.check_in, coalesce(b.check_out, b.check_in + 1)) && daterange(new.check_in, new.check_out)) THEN
        RAISE EXCEPTION 'DATES_TAKEN: Those nights are already booked. Pick other dates.';
      END IF;
    END IF;
  END IF;

  IF _uid IS NULL OR private.has_role(_uid, 'admin') OR new.status = old.status THEN
    RETURN new;
  END IF;
  IF _uid = old.host_id THEN
    IF NOT ((old.status = 'requested' AND new.status IN ('accepted','declined'))
         OR (old.status = 'accepted' AND new.status IN ('completed','cancelled'))) THEN
      RAISE EXCEPTION 'Invalid booking status change';
    END IF;
    IF old.status = 'requested' AND new.status = 'accepted' THEN
      IF old.created_at < now() - public.request_wait_limit(old.type) THEN
        RAISE EXCEPTION 'REQUEST_EXPIRED: This request closed because it waited too long.';
      END IF;
      IF EXISTS (SELECT 1 FROM listings l WHERE l.id = old.listing_id AND l.status <> 'active') THEN
        RAISE EXCEPTION 'LISTING_TAKEN: This listing is marked as taken. Make it available again first.';
      END IF;
      IF old.type = 'short_stay' AND EXISTS (
          SELECT 1 FROM bookings b WHERE b.listing_id = old.listing_id AND b.id <> old.id AND b.type = 'short_stay'
            AND b.status IN ('accepted','completed')
            AND daterange(b.check_in, coalesce(b.check_out, b.check_in + 1)) && daterange(old.check_in, coalesce(old.check_out, old.check_in + 1))) THEN
        RAISE EXCEPTION 'DATES_TAKEN: You already accepted a guest for some of these nights.';
      END IF;
      IF old.type = 'service' AND old.slot_at IS NOT NULL THEN
        SELECT count(*) INTO _taken FROM bookings b WHERE b.host_id = old.host_id AND b.type = 'service'
          AND b.id <> old.id AND b.status IN ('accepted','completed') AND b.slot_at = old.slot_at;
        SELECT coalesce(job_capacity, 1) INTO _cap FROM listings WHERE id = old.listing_id;
        IF _taken >= coalesce(_cap, 1) THEN
          RAISE EXCEPTION 'SLOT_FULL: You are already fully booked at this time.';
        END IF;
      END IF;
    END IF;
  ELSIF _uid = old.guest_id THEN
    IF NOT (old.status IN ('requested','accepted') AND new.status = 'cancelled') THEN
      RAISE EXCEPTION 'Only the provider can accept, decline or complete a booking';
    END IF;
  ELSE
    RAISE EXCEPTION 'Not allowed';
  END IF;
  RETURN new;
END $$;

DROP FUNCTION IF EXISTS public.my_incoming_requests();
CREATE FUNCTION public.my_incoming_requests()
RETURNS TABLE(id uuid, listing_id uuid, listing_title text, listing_segment text, listing_status text,
  type text, status text, check_in date, check_out date, guests integer, slot_at timestamptz,
  close_reason text, created_at timestamptz, guest_name text, service_place text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.listing_id, l.title, l.segment::text, l.status::text, b.type::text, b.status::text,
         b.check_in, b.check_out, b.guests, b.slot_at, b.close_reason, b.created_at,
         coalesce(nullif(split_part(coalesce(p.full_name, ''), ' ', 1), ''), '[REDACTED] tenant'),
         b.service_place
    FROM bookings b
    JOIN listings l ON l.id = b.listing_id
    LEFT JOIN profiles p ON p.id = b.guest_id
   WHERE b.host_id = auth.uid()
     AND (b.status IN ('requested','accepted') OR b.updated_at > now() - interval '3 days')
   ORDER BY (b.status = 'requested') DESC, b.created_at DESC
   LIMIT 100
$$;
REVOKE ALL ON FUNCTION public.my_incoming_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_incoming_requests() TO authenticated, service_role;