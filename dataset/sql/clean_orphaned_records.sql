-- =============================================================================
-- DỌN DẸP DỮ LIỆU MỒ CÔI (ORPHANED RECORDS) TRONG POSTGRESQL
-- Giúp loại bỏ hoàn toàn các cảnh báo WARN / Stack Trace "common frames omitted"
-- khi Hibernate thực hiện lệnh ALTER TABLE ADD CONSTRAINT lúc khởi động.
-- =============================================================================

DELETE FROM cv_security_checks WHERE resume_id NOT IN (SELECT id FROM resumes);
DELETE FROM interviews WHERE application_id NOT IN (SELECT id FROM applications);
DELETE FROM applications WHERE job_id NOT IN (SELECT id FROM jobs) OR candidate_id NOT IN (SELECT id FROM candidate_profiles);
DELETE FROM resumes WHERE candidate_id NOT IN (SELECT id FROM candidate_profiles);
DELETE FROM candidate_skills WHERE candidate_id NOT IN (SELECT id FROM candidate_profiles) OR skill_id NOT IN (SELECT id FROM skills);
DELETE FROM job_skills WHERE job_id NOT IN (SELECT id FROM jobs) OR skill_id NOT IN (SELECT id FROM skills);
