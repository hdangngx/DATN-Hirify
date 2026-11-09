# Dataset contract (do not commit real candidate or recruiter PII)

Required UTF-8 CSV headers: `text,label,split`

- `text`: a job description made from title + description + requirements + benefits.
- `label`: `SAFE`, `SUSPICIOUS`, or `SCAM`.
- `split`: `train`, `validation`, or `test`.

Do not assume job-board content is a legally established scam. Human reviewers
must annotate and adjudicate sources using clear criteria; preserve original
URL, retrieval date, license/permission, redaction history and label provenance
outside the public dataset. Avoid scraping behind authentication or contrary to
terms; respect robots, copyright and privacy restrictions.

Recommended annotation rules:
- SAFE: ordinary job ad with no observed concrete fraud indicators.
- SUSPICIOUS: ambiguous fees, unrealistic compensation, unverifiable company
  claims or off-platform contact patterns; needs human review.
- SCAM: clear, reviewer-confirmed fraudulent solicitation, illegal monetary
  demands or verified impersonation. Do not mark as SCAM solely for one keyword.

Use deduplication and company/source-aware train/test splits to reduce leakage.
Measure per-class precision, recall and F1, macro F1, confusion matrix and
false-positive rate. Review errors with at least two human annotators where possible.
The training script only checks exact duplicate text, not semantic near-duplicates
or company/source overlap. Add these controls before publishing scientific results.

No production training dataset or pretrained weights are included in this PR.
