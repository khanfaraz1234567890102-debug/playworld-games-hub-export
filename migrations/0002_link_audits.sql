CREATE TABLE IF NOT EXISTS playworld_link_audits (
  game_id text PRIMARY KEY,
  game_title text NOT NULL DEFAULT '',
  checked_at timestamptz NOT NULL DEFAULT now(),
  http_status integer,
  reachable boolean,
  check_result text NOT NULL DEFAULT 'unknown'
);
CREATE INDEX IF NOT EXISTS playworld_link_audits_checked_at_idx ON playworld_link_audits (checked_at DESC);