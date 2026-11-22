CREATE OR REPLACE FUNCTION public.protect_listing_verification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND auth.role() IS DISTINCT FROM 'service_role'
     AND current_user NOT IN ('postgres','service_role','supabase_admin')
     AND NOT private.has_role(auth.uid(), 'admin'::public.app_role) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification := 'unverified';
    ELSIF NEW.verification IS DISTINCT FROM OLD.verification THEN
      NEW.verification := OLD.verification;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS protect_listing_verification ON public.listings;
CREATE TRIGGER protect_listing_verification
BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.protect_listing_verification();

CREATE OR REPLACE FUNCTION public.protect_review_helpful_count()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND auth.role() IS DISTINCT FROM 'service_role'
     AND current_user NOT IN ('postgres','service_role','supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.helpful_count := 0;
    ELSIF NEW.helpful_count IS DISTINCT FROM OLD.helpful_count THEN
      NEW.helpful_count := OLD.helpful_count;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS protect_review_helpful_count ON public.reviews;
CREATE TRIGGER protect_review_helpful_count
BEFORE INSERT OR UPDATE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.protect_review_helpful_count();

REVOKE EXECUTE ON FUNCTION public.protect_listing_verification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_review_helpful_count() FROM PUBLIC, anon, authenticated;