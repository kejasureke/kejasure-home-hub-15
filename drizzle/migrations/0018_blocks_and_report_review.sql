CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own blocks readable" ON public.user_blocks FOR SELECT TO authenticated USING (auth.uid() = blocker_id);
CREATE POLICY "Block others" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK (auth.uid() = blocker_id);
CREATE POLICY "Unblock" ON public.user_blocks FOR DELETE TO authenticated USING (auth.uid() = blocker_id);

CREATE OR REPLACE FUNCTION private.is_blocked_pair(a uuid, b uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_blocks WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a))
$$;
REVOKE ALL ON FUNCTION private.is_blocked_pair(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.enforce_block_messages() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE other uuid;
BEGIN
  SELECT CASE WHEN c.participant_a = NEW.sender_id THEN c.participant_b ELSE c.participant_a END INTO other
  FROM public.conversations c WHERE c.id = NEW.conversation_id;
  IF other IS NOT NULL AND private.is_blocked_pair(NEW.sender_id, other) THEN
    RAISE EXCEPTION 'BLOCKED' USING HINT = 'You can no longer message this person.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_block_messages BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.enforce_block_messages();

CREATE OR REPLACE FUNCTION public.enforce_block_bookings() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF private.is_blocked_pair(NEW.guest_id, NEW.host_id) THEN
    RAISE EXCEPTION 'BLOCKED' USING HINT = 'You can''t send requests to this person.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_block_bookings BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.enforce_block_bookings();

-- Reports always start open.
CREATE OR REPLACE FUNCTION public.reports_start_open() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.status := 'open'; RETURN NEW; END $$;
CREATE TRIGGER trg_reports_start_open BEFORE INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.reports_start_open();

-- 3 distinct reporters hide a listing until review.
CREATE OR REPLACE FUNCTION public.auto_hide_reported_listing() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int; owner uuid; ttl text;
BEGIN
  IF NEW.target_type <> 'listing' THEN RETURN NEW; END IF;
  SELECT count(DISTINCT reporter_id) INTO n FROM public.reports
   WHERE target_type = 'listing' AND target_id = NEW.target_id AND status IN ('open','reviewing');
  IF n >= 3 THEN
    UPDATE public.listings SET status = 'archived' WHERE id = NEW.target_id AND status = 'active'
      RETURNING owner_id, title INTO owner, ttl;
    IF owner IS NOT NULL THEN
      INSERT INTO public.notifications(user_id, type, title, body)
      VALUES (owner, 'moderation', 'Listing hidden for review', 'Your listing "' || ttl || '" was reported by several users and is hidden while our team reviews it.');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_auto_hide_reported AFTER INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.auto_hide_reported_listing();

-- Only admins can take down or restore a taken-down listing.
CREATE OR REPLACE FUNCTION public.protect_listing_takedown() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE is_admin boolean := coalesce(auth.role() = 'service_role', false) OR coalesce(private.has_role(auth.uid(), 'admin'), false);
BEGIN
  IF NOT is_admin AND (OLD.status = 'rejected' OR NEW.status = 'rejected') AND NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status := OLD.status;
  END IF;
  -- Hidden-for-review listings can't be re-activated by the owner while reports are open.
  IF NOT is_admin AND OLD.status = 'archived' AND NEW.status = 'active' AND EXISTS (
    SELECT 1 FROM public.reports r WHERE r.target_type = 'listing' AND r.target_id = OLD.id AND r.status IN ('open','reviewing')
    GROUP BY r.target_id HAVING count(DISTINCT r.reporter_id) >= 3) THEN
    NEW.status := OLD.status;
  END IF;
  IF NEW.status = 'rejected' AND OLD.status <> 'rejected' THEN
    INSERT INTO public.notifications(user_id, type, title, body)
    VALUES (NEW.owner_id, 'moderation', 'Listing removed', 'Your listing "' || NEW.title || '" was removed for breaking KejaSure''s zero-tolerance rules on fraud and abuse.');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_protect_listing_takedown BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.protect_listing_takedown();