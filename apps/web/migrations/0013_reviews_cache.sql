-- Single-row cache for the merged Google + Firmy.cz reviews payload.
-- Refreshed once a day by the cron worker so that /reviews and the MCP get_reviews
-- tool never spend a Google Places Atmosphere call per visitor.
CREATE TABLE IF NOT EXISTS reviews_cache (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);
