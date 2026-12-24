-- Apply after 0001, initial seed and 0002. Source catalog remains authoritative.
CREATE TABLE IF NOT EXISTS render_generations (
  generation_id TEXT PRIMARY KEY NOT NULL,
  source_revision INTEGER NOT NULL CHECK(source_revision>=0),
  renderer_revision TEXT NOT NULL,
  expected_pages INTEGER NOT NULL CHECK(expected_pages>=8),
  status TEXT NOT NULL CHECK(status IN ('staging','ready','retired')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE IF NOT EXISTS catalog_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  source_revision INTEGER NOT NULL DEFAULT 0 CHECK(source_revision>=0),
  published_generation TEXT REFERENCES render_generations(generation_id) ON DELETE RESTRICT,
  published_revision INTEGER,
  CHECK((published_generation IS NULL AND published_revision IS NULL) OR (published_generation IS NOT NULL AND published_revision IS NOT NULL AND published_revision<=source_revision))
) STRICT;
INSERT INTO catalog_state(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS rendered_pages (
  generation_id TEXT NOT NULL REFERENCES render_generations(generation_id) ON DELETE RESTRICT,
  audience TEXT NOT NULL CHECK(audience IN ('public','preview')),
  route TEXT NOT NULL CHECK(substr(route,1,1)='/' AND instr(route,'?')=0 AND instr(route,'#')=0 AND length(route)<=160),
  status INTEGER NOT NULL CHECK(status IN (200,404)),
  content_type TEXT NOT NULL CHECK(content_type IN ('text/html; charset=utf-8','application/xml; charset=utf-8')),
  sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
  gzip_base64 TEXT NOT NULL CHECK(length(gzip_base64)>0 AND length(gzip_base64)<=1500000),
  PRIMARY KEY(generation_id,audience,route)
) STRICT;
-- A staging generation can be populated; ready generations are immutable.
CREATE TRIGGER IF NOT EXISTS render_page_insert_guard BEFORE INSERT ON rendered_pages
WHEN (SELECT status FROM render_generations WHERE generation_id=NEW.generation_id) IS NOT 'staging'
BEGIN SELECT RAISE(ABORT,'Snapshot is immutable'); END;
CREATE TRIGGER IF NOT EXISTS render_page_update_guard BEFORE UPDATE ON rendered_pages
WHEN (SELECT status FROM render_generations WHERE generation_id=OLD.generation_id) IS NOT 'staging'
 OR (SELECT status FROM render_generations WHERE generation_id=NEW.generation_id) IS NOT 'staging'
BEGIN SELECT RAISE(ABORT,'Snapshot is immutable'); END;
CREATE TRIGGER IF NOT EXISTS render_page_delete_guard BEFORE DELETE ON rendered_pages
WHEN (SELECT status FROM render_generations WHERE generation_id=OLD.generation_id) IS 'ready'
BEGIN SELECT RAISE(ABORT,'Ready snapshot is immutable'); END;
CREATE TRIGGER IF NOT EXISTS generation_update_guard BEFORE UPDATE ON render_generations
WHEN OLD.generation_id IS NOT NEW.generation_id OR OLD.source_revision IS NOT NEW.source_revision OR OLD.renderer_revision IS NOT NEW.renderer_revision
 OR OLD.expected_pages IS NOT NEW.expected_pages OR OLD.created_at IS NOT NEW.created_at
 OR NOT ((OLD.status='staging' AND NEW.status='ready' AND OLD.expected_pages=(SELECT count(*) FROM rendered_pages WHERE generation_id=OLD.generation_id))
         OR (OLD.status='ready' AND NEW.status='retired' AND NOT EXISTS(SELECT 1 FROM catalog_state WHERE published_generation=OLD.generation_id)))
BEGIN SELECT RAISE(ABORT,'Invalid snapshot transition'); END;
CREATE TRIGGER IF NOT EXISTS state_publish_guard BEFORE UPDATE OF published_generation,published_revision ON catalog_state
WHEN NEW.published_generation IS NOT OLD.published_generation OR NEW.published_revision IS NOT OLD.published_revision
BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM render_generations g WHERE g.generation_id=NEW.published_generation AND g.status='ready' AND g.source_revision=NEW.published_revision AND NEW.published_revision=NEW.source_revision AND g.expected_pages=(SELECT count(*) FROM rendered_pages p WHERE p.generation_id=g.generation_id))
 THEN RAISE(ABORT,'Incomplete or outdated snapshot') END;
END;
CREATE TRIGGER IF NOT EXISTS snapshot_state_no_delete BEFORE DELETE ON catalog_state BEGIN SELECT RAISE(ABORT,'Catalog state required'); END;
-- Each logical change invalidates a candidate generation; double increments are harmless.
CREATE TRIGGER IF NOT EXISTS rev_seasons_insert AFTER INSERT ON seasons BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_seasons_update AFTER UPDATE ON seasons BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_seasons_delete AFTER DELETE ON seasons BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_entries_insert AFTER INSERT ON entries BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_entries_update AFTER UPDATE ON entries BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_entries_delete AFTER DELETE ON entries BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_translations_insert AFTER INSERT ON translations BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_translations_update AFTER UPDATE ON translations BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS rev_translations_delete AFTER DELETE ON translations BEGIN UPDATE catalog_state SET source_revision=source_revision+1 WHERE id=1; END;
