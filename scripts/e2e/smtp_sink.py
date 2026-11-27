"""Local SMTP capture only; never forwards mail. Requires Python 3.11."""
import asyncore
import json
import os
from pathlib import Path
import smtpd


class Capture(smtpd.SMTPServer):
    def process_message(self, peer, mailfrom, rcpttos, data, **kwargs):
        with (Path(os.environ['E2E_RUN_DIR']) / 'mail.jsonl').open('a') as out:
            out.write(json.dumps({'to': rcpttos, 'data': data.decode('utf-8')}) + '\n')


Capture(('127.0.0.1', int(os.environ['E2E_SMTP_PORT'])), None)
asyncore.loop()
