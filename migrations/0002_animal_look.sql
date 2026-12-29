-- SQLite cannot change a CHECK, so the table is copied. Every legend keeps its number and its votes.
-- The votes are copied too, because dropping a table that they point to fails.
CREATE TABLE legends_new (
  id INTEGER PRIMARY KEY,
  word TEXT NOT NULL UNIQUE,
  look TEXT NOT NULL CHECK (look IN ('normal', 'crazy', 'animal')),
  drawing INTEGER NOT NULL, -- version of the drawing code, so that a legend never changes its face
  mother TEXT,
  father TEXT,
  finder TEXT NOT NULL,
  found_at INTEGER NOT NULL
);
INSERT INTO legends_new SELECT id, word, look, drawing, mother, father, finder, found_at FROM legends;
CREATE TABLE votes_new (
  legend INTEGER NOT NULL REFERENCES legends_new (id),
  voter TEXT NOT NULL,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (legend, voter)
) WITHOUT ROWID;
INSERT INTO votes_new SELECT legend, voter, value FROM votes;
DROP TABLE votes;
DROP TABLE legends;
ALTER TABLE legends_new RENAME TO legends;
ALTER TABLE votes_new RENAME TO votes;
