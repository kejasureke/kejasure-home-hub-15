ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS moderation_reason text,
  ADD COLUMN IF NOT EXISTS hidden_at timestamptz;

CREATE OR REPLACE FUNCTION public.moderate_message()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE t text := lower(coalesce(NEW.body,''));
BEGIN
  NEW.flagged := false; NEW.moderation_reason := NULL; NEW.hidden_at := NULL;
  IF t ~ '(\mmalaya\M|\mmsenge\M|\mkuma\M|fuck|\mbitch\M|i will kill you|nitakuua)' THEN
    RAISE EXCEPTION 'message_blocked: abusive language is not allowed' USING ERRCODE = 'P0001';
  END IF;
  IF t ~ '(send (me )?(the )?(deposit|money|cash|rent)|pay (the )?(deposit|booking fee|viewing fee)|till (number|no)|paybill|lipa (kwanza|deposit|na m-?pesa)|tuma (pesa|deposit)|viewing fee|booking fee|whatsapp me|western union)' THEN
    NEW.flagged := true; NEW.moderation_reason := 'payment_request';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS messages_moderate ON public.messages;
CREATE TRIGGER messages_moderate BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.moderate_message();

CREATE OR REPLACE FUNCTION public.guard_message_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR private.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF NEW.body IS DISTINCT FROM OLD.body OR NEW.attachment_url IS DISTINCT FROM OLD.attachment_url
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
     OR NEW.flagged IS DISTINCT FROM OLD.flagged OR NEW.moderation_reason IS DISTINCT FROM OLD.moderation_reason
     OR NEW.hidden_at IS DISTINCT FROM OLD.hidden_at OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only read status can be changed';
  END IF;
  IF NEW.read_at IS DISTINCT FROM OLD.read_at AND OLD.sender_id = auth.uid() THEN
    RAISE EXCEPTION 'Only the recipient can mark a message read';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS messages_guard_update ON public.messages;
CREATE TRIGGER messages_guard_update BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.guard_message_update();

CREATE POLICY "Admins view messages" ON public.messages FOR SELECT TO authenticated USING (private.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins moderate messages" ON public.messages FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.auto_hide_reported_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.target_type = 'message' AND (SELECT count(DISTINCT reporter_id) FROM public.reports
      WHERE target_type='message' AND target_id = NEW.target_id) >= 3 THEN
    UPDATE public.messages SET hidden_at = now(), moderation_reason = coalesce(moderation_reason,'reported')
      WHERE id = NEW.target_id AND hidden_at IS NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.auto_hide_reported_message() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS reports_auto_hide_message ON public.reports;
CREATE TRIGGER reports_auto_hide_message AFTER INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.auto_hide_reported_message();