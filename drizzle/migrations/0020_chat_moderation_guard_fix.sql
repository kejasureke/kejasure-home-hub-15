CREATE OR REPLACE FUNCTION public.guard_message_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('authenticated','anon') OR auth.uid() IS NULL OR private.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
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