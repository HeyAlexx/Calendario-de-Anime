-- Apply AFTER importing and validating the initial snapshot.
-- Keep the exact imported historical lastModified values, then update on edits.
CREATE TRIGGER IF NOT EXISTS entry_added AFTER INSERT ON entries BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now')) WHERE year=NEW.year AND season=NEW.season;
END;
CREATE TRIGGER IF NOT EXISTS entry_changed AFTER UPDATE ON entries
WHEN OLD.year IS NOT NEW.year OR OLD.season IS NOT NEW.season OR OLD.source_order IS NOT NEW.source_order OR OLD.position IS NOT NEW.position OR OLD.payload_json IS NOT NEW.payload_json BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now'))
  WHERE (year=NEW.year AND season=NEW.season) OR (year=OLD.year AND season=OLD.season);
END;
CREATE TRIGGER IF NOT EXISTS entry_removed AFTER DELETE ON entries BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now')) WHERE year=OLD.year AND season=OLD.season;
END;
CREATE TRIGGER IF NOT EXISTS translation_added AFTER INSERT ON translations BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now')) WHERE (year,season) IN (SELECT year,season FROM entries WHERE entry_id=NEW.entry_id);
END;
CREATE TRIGGER IF NOT EXISTS translation_changed AFTER UPDATE ON translations
WHEN OLD.entry_id IS NOT NEW.entry_id OR OLD.payload_json IS NOT NEW.payload_json BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now')) WHERE (year,season) IN (SELECT year,season FROM entries WHERE entry_id IN (OLD.entry_id,NEW.entry_id));
END;
CREATE TRIGGER IF NOT EXISTS translation_removed AFTER DELETE ON translations BEGIN
  UPDATE seasons SET metadata_json=json_set(metadata_json,'$.lastModified',date('now')) WHERE (year,season) IN (SELECT year,season FROM entries WHERE entry_id=OLD.entry_id);
END;
