CREATE TABLE IF NOT EXISTS playworld_catalogue_cache (
  cache_key text PRIMARY KEY,
  games jsonb NOT NULL,
  total_available integer NOT NULL DEFAULT 0,
  source_updated_at text NOT NULL DEFAULT '',
  cached_at timestamptz NOT NULL DEFAULT now()
);