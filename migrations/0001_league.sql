CREATE TABLE players (
  alias TEXT PRIMARY KEY,
  rescue TEXT NOT NULL UNIQUE,
  revision INTEGER NOT NULL DEFAULT 0,
  saved TEXT,
  level INTEGER NOT NULL DEFAULT 1,
  updated INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  player TEXT NOT NULL REFERENCES players(alias),
  expires INTEGER NOT NULL
);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE rooms (
  code TEXT PRIMARY KEY,
  season TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('normal','ranked')),
  capacity INTEGER NOT NULL CHECK (capacity IN (2,4)),
  deck TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX room_expiry ON rooms(expires);
CREATE TABLE entries (
  room TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  player TEXT NOT NULL REFERENCES players(alias),
  score INTEGER,
  PRIMARY KEY(room,player)
);
CREATE INDEX player_rooms ON entries(player);
CREATE TABLE awards (
  player TEXT NOT NULL REFERENCES players(alias),
  source TEXT NOT NULL,
  season TEXT NOT NULL,
  coins INTEGER NOT NULL CHECK (coins>0),
  rp INTEGER NOT NULL DEFAULT 0,
  cup INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(player,source)
);
CREATE INDEX seasonal_board ON awards(season,player,rp);
CREATE TABLE counters (bucket TEXT PRIMARY KEY, total INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX counter_expiry ON counters(expires);
