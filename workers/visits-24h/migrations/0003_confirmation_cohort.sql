-- Track accepted confirmation requests, with no email or subscriber ID in the cohort.
CREATE TABLE IF NOT EXISTS analytics_confirmation_attempts (
  id INTEGER PRIMARY KEY,
  token_hash TEXT UNIQUE,
  requested_at INTEGER NOT NULL,
  confirmed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_analytics_confirmation_requested
  ON analytics_confirmation_attempts(requested_at);

CREATE TRIGGER IF NOT EXISTS analytics_confirmation_requested
AFTER INSERT ON alert_subscriptions
WHEN NEW.state = 'pending' AND NEW.confirmation_hash IS NOT NULL
BEGIN
  INSERT INTO analytics_confirmation_attempts (token_hash, requested_at)
  VALUES (NEW.confirmation_hash, NEW.requested_at);
END;

CREATE TRIGGER IF NOT EXISTS analytics_confirmation_reissued
AFTER UPDATE OF confirmation_hash ON alert_subscriptions
WHEN NEW.state <> 'confirmed' AND NEW.confirmation_hash IS NOT NULL
  AND NEW.confirmation_hash IS NOT OLD.confirmation_hash
BEGIN
  UPDATE analytics_confirmation_attempts SET token_hash = NULL WHERE token_hash = OLD.confirmation_hash;
  INSERT INTO analytics_confirmation_attempts (token_hash, requested_at)
  VALUES (NEW.confirmation_hash, NEW.requested_at);
END;

CREATE TRIGGER IF NOT EXISTS analytics_confirmation_completed
AFTER UPDATE OF state ON alert_subscriptions
WHEN OLD.state <> 'confirmed' AND NEW.state = 'confirmed'
BEGIN
  UPDATE analytics_confirmation_attempts
    SET confirmed_at = NEW.confirmed_at, token_hash = NULL
    WHERE token_hash = OLD.confirmation_hash;
END;
