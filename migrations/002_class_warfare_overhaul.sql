ALTER TABLE class_warfare ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE class_warfare ADD COLUMN rebuild_end_ms INTEGER NOT NULL DEFAULT 0;
ALTER TABLE class_warfare ADD COLUMN invasion_start_ms INTEGER NOT NULL DEFAULT 0;
ALTER TABLE class_warfare ADD COLUMN victory_week_index INTEGER NOT NULL DEFAULT -1;
