-- The hall of fame. Rows are never deleted, so `id` is also the number on the portrait.
CREATE TABLE legends (
  id INTEGER PRIMARY KEY,
  word TEXT NOT NULL UNIQUE,
  look TEXT NOT NULL CHECK (look IN ('normal', 'crazy')),
  drawing INTEGER NOT NULL, -- version of the drawing code, so that a legend never changes its face
  mother TEXT,
  father TEXT,
  finder TEXT NOT NULL,
  found_at INTEGER NOT NULL
);
CREATE TABLE votes (
  legend INTEGER NOT NULL REFERENCES legends (id),
  voter TEXT NOT NULL,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (legend, voter)
) WITHOUT ROWID;
