CREATE TABLE IF NOT EXISTS public.skyports_saves (
  id text PRIMARY KEY,
  body jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object')
);
ALTER TABLE public.skyports_saves ENABLE ROW LEVEL SECURITY;
