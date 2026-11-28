CREATE TABLE public.device_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_hash text NOT NULL,
  poll_hash text NOT NULL,
  device_name text NOT NULL DEFAULT 'Computer',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','delivered','revoked')),
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '2 minutes',
  approved_at timestamptz,
  last_seen_at timestamptz
);
GRANT ALL ON public.device_links TO service_role;
ALTER TABLE public.device_links ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_device_links_user ON public.device_links(user_id);