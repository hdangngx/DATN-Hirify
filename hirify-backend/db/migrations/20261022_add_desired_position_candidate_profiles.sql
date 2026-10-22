-- HIRIFY MIGRATION: Bổ sung trường vị trí mong muốn cho candidate_profiles (AI Auto-fill)
ALTER TABLE candidate_profiles
ADD COLUMN IF NOT EXISTS desired_position VARCHAR(150);