-- =============================================================================
-- HIRIFY - MIGRATION: Bổ sung các cột lưu văn bản trích xuất CV cho bảng resumes
-- ngày 22/10/2026
-- =============================================================================

ALTER TABLE resumes 
ADD COLUMN IF NOT EXISTS extracted_text TEXT,
ADD COLUMN IF NOT EXISTS parsing_status VARCHAR(20) DEFAULT 'PENDING';

-- Cập nhật giá trị mặc định cho các bản ghi cũ (nếu có)
UPDATE resumes 
SET parsing_status = 'PENDING' 
WHERE parsing_status IS NULL;