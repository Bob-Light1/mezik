-- This migration creates full-text search triggers for songs, artists, and albums.
-- The tsvector columns (searchVec) are kept up to date automatically by these triggers.

-- Songs FTS trigger
CREATE OR REPLACE FUNCTION songs_search_vec_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVec" := to_tsvector('english',
    coalesce(NEW.title, '') || ' ' ||
    coalesce((SELECT "stageName" FROM artists WHERE id = NEW."artistId"), '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER songs_search_vec_trigger
BEFORE INSERT OR UPDATE ON songs
FOR EACH ROW EXECUTE FUNCTION songs_search_vec_update();

-- Artists FTS trigger
CREATE OR REPLACE FUNCTION artists_search_vec_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVec" := to_tsvector('english',
    coalesce(NEW."stageName", '') || ' ' ||
    coalesce(NEW.bio, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER artists_search_vec_trigger
BEFORE INSERT OR UPDATE ON artists
FOR EACH ROW EXECUTE FUNCTION artists_search_vec_update();

-- Albums FTS trigger
CREATE OR REPLACE FUNCTION albums_search_vec_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVec" := to_tsvector('english',
    coalesce(NEW.title, '') || ' ' ||
    coalesce((SELECT "stageName" FROM artists WHERE id = NEW."artistId"), '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER albums_search_vec_trigger
BEFORE INSERT OR UPDATE ON albums
FOR EACH ROW EXECUTE FUNCTION albums_search_vec_update();

-- GIN indexes for FTS.
-- NOTE: CONCURRENTLY cannot be used here — Prisma Migrate runs each migration
-- inside a transaction, and CREATE INDEX CONCURRENTLY is forbidden in a transaction.
CREATE INDEX IF NOT EXISTS idx_songs_search_vec ON songs USING gin("searchVec");
CREATE INDEX IF NOT EXISTS idx_artists_search_vec ON artists USING gin("searchVec");
CREATE INDEX IF NOT EXISTS idx_albums_search_vec ON albums USING gin("searchVec");
