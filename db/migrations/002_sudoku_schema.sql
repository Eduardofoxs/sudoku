-- Migración 002 · Esquema relacional de Ciber Sudoku 2077 (H10.2)
-- 6 tablas con claves primarias/foráneas, NOT NULL, UNIQUE, CHECK y relación N:M (puzzles <-> tags).

CREATE TABLE users (
  id            integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      text        NOT NULL UNIQUE CHECK (char_length(trim(username)) BETWEEN 3 AND 40),
  email         text        NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
  password_hash text        NOT NULL CHECK (char_length(password_hash) >= 8),
  role          text        NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE puzzles (
  id            integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  difficulty    text        NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  mode          text        NOT NULL DEFAULT 'classic' CHECK (mode IN ('classic', 'cube')),
  initial_board text        NOT NULL CHECK (char_length(initial_board) >= 81),
  solution      text        NOT NULL CHECK (char_length(solution) >= 81),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE games (
  id              integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         integer     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  puzzle_id       integer     NOT NULL REFERENCES puzzles(id) ON DELETE RESTRICT,
  current_board   text        NOT NULL CHECK (char_length(current_board) >= 81),
  notes_json      text        NOT NULL DEFAULT '{}',
  elapsed_seconds integer     NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0),
  status          text        NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE moves (
  id             integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_id        integer     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  row_index      integer     NOT NULL CHECK (row_index BETWEEN 0 AND 8),
  col_index      integer     NOT NULL CHECK (col_index BETWEEN 0 AND 8),
  cube_face      text        NOT NULL DEFAULT 'front' CHECK (cube_face IN ('front', 'back', 'left', 'right', 'top', 'bottom')),
  previous_value integer     NOT NULL DEFAULT 0 CHECK (previous_value BETWEEN 0 AND 9),
  new_value      integer     NOT NULL DEFAULT 0 CHECK (new_value BETWEEN 0 AND 9),
  is_note        boolean     NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tags (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text    NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 2 AND 50),
  slug text    NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$')
);

CREATE TABLE puzzle_tags (
  puzzle_id   integer     NOT NULL REFERENCES puzzles(id) ON DELETE CASCADE,
  tag_id      integer     NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (puzzle_id, tag_id)
);