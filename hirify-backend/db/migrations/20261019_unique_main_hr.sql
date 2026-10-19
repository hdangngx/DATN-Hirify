-- Apply manually to an existing PostgreSQL database after checking the query below.
-- Do not run schema.sql, which contains DROP TABLE statements.
-- Check whether any company already has multiple approved Main HR entries:
-- SELECT company_id, COUNT(*) FROM company_recruiters
-- WHERE role = 'MAIN_HR' AND status = 'APPROVED'
-- GROUP BY company_id HAVING COUNT(*) > 1;
-- Resolve duplicate approved Main HR memberships before creating this index.
CREATE UNIQUE INDEX IF NOT EXISTS ux_company_main_hr_approved
ON company_recruiters (company_id)
WHERE role = 'MAIN_HR' AND status = 'APPROVED';
