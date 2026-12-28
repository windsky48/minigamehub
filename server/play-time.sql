CREATE TABLE IF NOT EXISTS public.hub_play_time (
  player text PRIMARY KEY,
  game text NOT NULL,
  session uuid NOT NULL,
  last_seen timestamptz NOT NULL,
  milliseconds_by_game jsonb NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.hub_play_time ENABLE ROW LEVEL SECURITY;
