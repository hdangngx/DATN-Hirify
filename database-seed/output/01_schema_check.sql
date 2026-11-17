-- Read-only compatibility checks for PostgreSQL.
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('roles','users','skills','companies','company_recruiters',
    'candidate_profiles','candidate_skills','resumes','cv_security_checks','jobs',
    'job_skills','applications','interviews','saved_jobs','chat_sessions','chat_messages')
ORDER BY table_name;
