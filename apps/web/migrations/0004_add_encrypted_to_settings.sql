-- Migration to add encrypted flag to settings table
ALTER TABLE settings ADD COLUMN encrypted INTEGER NOT NULL DEFAULT 0;
