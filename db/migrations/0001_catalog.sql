-- Independent catalog database. Apply only to a NEW Anime Calendar D1.
CREATE TABLE IF NOT EXISTS seasons (
  year INTEGER NOT NULL CHECK(year BETWEEN 1900 AND 9999),
  season TEXT NOT NULL CHECK(season IN ('winter','spring','summer','autumn','unclassified')),
  metadata_json TEXT NOT NULL CHECK(json_valid(metadata_json)),
  CHECK(json_extract(metadata_json,'$.year') IS year AND json_extract(metadata_json,'$.season') IS season),
  PRIMARY KEY (year,season)
) STRICT;
CREATE TABLE IF NOT EXISTS entries (
  entry_id TEXT PRIMARY KEY NOT NULL,
  year INTEGER NOT NULL,
  season TEXT NOT NULL,
  source_order INTEGER NOT NULL,
  position INTEGER NOT NULL CHECK(position >= 0),
  payload_json TEXT NOT NULL CHECK(json_valid(payload_json) AND json_type(payload_json)='object'),
  CHECK(json_extract(payload_json,'$.sourceOrder') IS source_order),
  CHECK(json_type(payload_json,'$.title') IS 'text' AND length(trim(json_extract(payload_json,'$.title'))) > 0),
  CHECK(coalesce(json_extract(payload_json,'$.format') IN ('TV','SHORT','MOVIE','SPECIAL'),0)),
  UNIQUE(year,season,source_order),
  UNIQUE(year,season,position),
  FOREIGN KEY(year,season) REFERENCES seasons(year,season) ON UPDATE CASCADE ON DELETE RESTRICT
) STRICT;
CREATE TABLE IF NOT EXISTS translations (
  entry_id TEXT PRIMARY KEY NOT NULL REFERENCES entries(entry_id) ON DELETE RESTRICT,
  payload_json TEXT NOT NULL CHECK(json_valid(payload_json) AND json_type(payload_json)='object')
) STRICT;
