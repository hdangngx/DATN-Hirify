-- HIRIFY MIGRATION: Bổ sung trường mức lương mong muốn tối thiểu (VNĐ/tháng) cho candidate_profiles
ALTER TABLE candidate_profiles
ADD COLUMN IF NOT EXISTS expected_salary NUMERIC(15, 2) NULL;
