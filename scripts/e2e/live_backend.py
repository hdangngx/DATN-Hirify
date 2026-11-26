"""Load ONLY Gemini credentials, never source development database/mail settings."""
import os
from pathlib import Path

root = Path(__file__).resolve().parents[2]
allowed = {'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_FALLBACK_MODELS'}
config = {}
source = Path(os.environ.get('E2E_AI_ENV_FILE', root / 'hirify-backend/.env.local'))
if source.exists():
    for line in source.read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=', 1)
            if key.strip() in allowed:
                config[key.strip()] = value.strip().strip('"\'')
for key in allowed:
    if os.environ.get(key):
        config[key] = os.environ[key]
if not config.get('GEMINI_API_KEY'):
    raise SystemExit('BLOCKED: GEMINI_API_KEY is not configured')
os.environ.update(config)
os.environ.update({
    'POSTGRES_URL': 'jdbc:postgresql://127.0.0.1:55437/hirify_p27e',
    'POSTGRES_USER': 'hirify_e2e', 'POSTGRES_PASSWORD': '',
    'SPRING_PROFILES_ACTIVE': 'e2e', 'SERVER_PORT': '18088',
    'REDIS_HOST': '127.0.0.1', 'REDIS_PORT': '56387', 'REDIS_PASSWORD': '',
    'JWT_SECRET': '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    'RESUME_UPLOAD_DIR': str(Path(os.environ['E2E_RUN_DIR']) / 'uploads'),
    'OPENAI_API_KEY': '', 'ML_MODERATION_ENABLED': 'false',
    'SPRING_MAIL_USERNAME': '', 'SPRING_MAIL_PASSWORD': '', 'AI_MATCHING_STRATEGY': 'BOTH',
})
os.chdir(root / 'hirify-backend')
os.execvp('java', ['java', '-jar', 'target/jobportal-0.0.1-SNAPSHOT.jar', '--spring.sql.init.mode=never'])
