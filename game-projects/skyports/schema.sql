CREATE TABLE IF NOT EXISTS public.skyports_saves (
  id text PRIMARY KEY,
  body jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object')
);
ALTER TABLE public.skyports_saves ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.skyports_saves ADD COLUMN IF NOT EXISTS owner text;
ALTER TABLE public.skyports_saves ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS skyports_saves_owner_created_idx ON public.skyports_saves (owner,created_at);
