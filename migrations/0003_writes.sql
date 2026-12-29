-- Counts writes per visitor and minute, to stop floods. `who` is a hash that changes every minute, so no address is stored.
CREATE TABLE writes (
  who TEXT PRIMARY KEY,
  minute INTEGER NOT NULL,
  count INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX writes_minute ON writes (minute);
