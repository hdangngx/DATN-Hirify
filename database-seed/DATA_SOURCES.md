# Hirify seed data source audit

Verified: 2026-11-16

This is the Step 1 source audit. No project source files were changed and no
seed-generation script has been run yet.

## Recommended primary source

| Dataset | Verified facts | License | URL |
|---|---|---|---|
| **VietJobs** | 48,092 Vietnamese job advertisements, 15M+ words, 34 provinces/municipalities, 16 categories. The Hugging Face dataset exposes `job_title`, `location`, `qualifications`, `technical_skills`, `benefits`, `description`, `requirements_text`, salary, contract type, and experience fields. | MIT (repository license; retain attribution and verify dataset-card terms before redistribution) | [GitHub repository](https://github.com/VinNLP/VietJobs), [Hugging Face dataset](https://huggingface.co/datasets/dinhieufam/VietJobs), [sample CSV](https://github.com/VinNLP/VietJobs/blob/main/data/VietJobs_sample.csv) |

**Attribution:** VinNLP repository, copyright 2025 VinNLP. The repository names
Hieu Pham-Dinh, Hung Nguyen Huy, and Mo El-Haj as contributors and links to
VinUniversity. The repository states that the collection covers July–October
2025.

## Additional verified sources

| Dataset | Verified facts | License | URL |
|---|---|---|---|
| **vn_jobs** | 85,501 rows on Hugging Face (`68,401` train rows shown), with Vietnamese job titles, job type, position level, city, experience, skills, fields, salary, and a normalized job-info field. | The dataset page did not expose a license in the verified metadata; treat as **license unknown** until the author confirms it. | [Hugging Face dataset](https://huggingface.co/datasets/tinh2312/vn_jobs) |
| **Vietnam IT Jobs – Raw Data from TopCV (2026)** | Raw TopCV.vn postings collected using Selenium; fields include title, company, location, experience, salary, posting date, and URL. The downloadable archive is publicly listed by Kaggle and is 75,558 bytes. | CC BY 4.0 | [Kaggle dataset](https://www.kaggle.com/datasets/baocgb/vietnam-it-jobs-raw-data-from-topcv-2026) |
| **Vietnam Jobs Dataset** | Kaggle metadata describes `jobs.csv` as 215 rows (despite the page title/overview mentioning 85k), with job title, type, level, city, experience, skills, fields, salary, and unit. The source is stated as internal data collection. | MIT | [Kaggle dataset](https://www.kaggle.com/datasets/nguyenchitinh/vietnam-jobs-dataset) |

## Selection and compliance notes

1. Use **VietJobs** as the primary source for job descriptions, requirements,
   benefits, locations, categories, experience, and salary ranges.
2. Use **TopCV raw data** only where company names or additional IT postings
   are needed, preserving the stated CC BY 4.0 attribution and source URLs.
3. Do not use `vn_jobs` until its license is confirmed by the dataset author.
4. The Kaggle Vietnam Jobs dataset is supplementary only because its stated
   source is internal and its advertised size conflicts with the documented
   215-row file.
5. These sources contain job-advertisement data, not authenticated candidate
   CVs, accounts, chat histories, interviews, or security scans. Those tables
   must be clearly labeled as synthetic/demo records derived from observed
   schema patterns; do not present them as real people or real events.
6. Before downloading, review each source's current terms and retain a copy of
   the original files and checksums under `database-seed/raw/`.

## Downloaded source artifacts

The following files were downloaded after the source audit:

| File | Origin | SHA-256 |
|---|---|---|
| `raw/VietJobs_sample.csv` | VietJobs GitHub sample CSV | `07D87F45BE1A7326B2253822113D669FFCD2D5D6D65BF0D3EF36975D8120780E` |
| `raw/topcv_jobs.zip` | Kaggle TopCV dataset, version 1 | `29651EB3E85D4D5B0FB8E45F968E01585C51DE95F038CB850DC72607352F0426` |

The TopCV archive was extracted to `raw/topcv/topcv_jobs.csv`. The source
contains 1,550 CSV records after parsing multiline fields; the VietJobs sample
contains 5 records.
