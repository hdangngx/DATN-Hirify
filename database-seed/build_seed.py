"""Build a deterministic Hirify demo seed from downloaded public datasets.

Only source-derived job/company fields are imported from raw/. Accounts,
candidates, CVs, applications, interviews, chats, and security checks are
synthetic demo fixtures and are labeled as such in the generated guide.
"""

from __future__ import annotations

import ast
import csv
import json
import re
import shutil
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).parent
RAW = ROOT / "raw"
OUT = ROOT / "output"
PASSWORD = "$2a$10$LZfzjVTr8uPkISyNFm9MJOSE1v2HUc/gf1d0nMcV8K/uaP2hrwi32"
NOW = datetime(2026, 11, 16, 10, 0, 0)

SKILL_CATALOG = [
    ("Java", "Programming"), ("Spring Boot", "Backend"), ("ReactJS", "Frontend"),
    ("JavaScript", "Programming"), ("TypeScript", "Programming"), ("Python", "Programming"),
    ("SQL", "Database"), ("PostgreSQL", "Database"), ("MySQL", "Database"),
    ("Docker", "DevOps"), ("Kubernetes", "DevOps"), ("Git", "Tools"),
    ("REST API", "Backend"), ("Microservices", "Backend"), ("Jira", "Tools"),
    ("Agile", "Methodology"), ("Figma", "Design"), ("UI/UX", "Design"),
    ("SEO", "Marketing"), ("Digital Marketing", "Marketing"), ("Content Marketing", "Marketing"),
    ("Google Ads", "Marketing"), ("Facebook Ads", "Marketing"), ("Sales", "Business"),
    ("B2B Sales", "Business"), ("Customer Service", "Business"), ("Negotiation", "Business"),
    ("Business Analysis", "Business"), ("Project Management", "Management"),
    ("Excel", "Office"), ("Power BI", "Data"), ("Data Analysis", "Data"),
    ("Accounting", "Finance"), ("Financial Analysis", "Finance"), ("Recruitment", "HR"),
    ("Payroll", "HR"), ("English", "Language"), ("Chinese", "Language"),
    ("AutoCAD", "Engineering"), ("Quality Assurance", "Engineering"),
    ("Testing", "Engineering"), ("Communication", "Soft skills"),
    ("Teamwork", "Soft skills"), ("Problem Solving", "Soft skills"),
    ("Interviewing", "Soft skills"),
    ("Presentation", "Soft skills"), ("Leadership", "Soft skills"),
    ("Time Management", "Soft skills"), ("Research", "Soft skills"),
]

CATEGORY_RULES = [
    (("it", "developer", "software", "java", "python", "tester", "technical", "data", "devops", "unity"), "INFORMATION_TECHNOLOGY"),
    (("sales", "business", "kinh doanh", "bán hàng", "customer", "telesale"), "BUSINESS"),
    (("marketing", "content", "seo", "digital", "media", "truyền thông"), "MARKETING"),
    (("account", "finance", "financial", "kế toán", "tài chính", "bank"), "FINANCE"),
    (("design", "designer", "ui/ux", "graphic", "thiết kế"), "DESIGN"),
    (("hr", "human resource", "recruit", "nhân sự", "tuyển dụng"), "HUMAN_RESOURCES"),
]

CANDIDATE_ARCHETYPES = [
    {
        "name": "Lê Minh Quân", "headline": "Java Backend Developer", "position": "Java Backend Developer",
        "summary": "Lập trình viên Java có 3 năm kinh nghiệm xây dựng REST API bằng Spring Boot, làm việc với PostgreSQL và Docker. Có kinh nghiệm tối ưu truy vấn, viết unit test và phối hợp theo quy trình Agile.",
        "years": 3, "location": "Hà Nội", "skills": ("Java", "Spring Boot", "PostgreSQL", "Docker"),
        "resume": "Lê Minh Quân - Java Backend Developer. 3 năm kinh nghiệm Spring Boot, REST API, PostgreSQL, Docker, Git, Agile. Đã xây dựng hệ thống quản lý đơn hàng và tích hợp thanh toán."
    },
    {
        "name": "Nguyễn Hoàng Anh", "headline": "Frontend Developer", "position": "ReactJS Frontend Developer",
        "summary": "Frontend Developer có 2 năm kinh nghiệm phát triển giao diện ReactJS và TypeScript. Tập trung vào thiết kế responsive, quản lý state, gọi REST API và cải thiện trải nghiệm người dùng.",
        "years": 2, "location": "Hồ Chí Minh", "skills": ("ReactJS", "TypeScript", "JavaScript", "Figma"),
        "resume": "Nguyễn Hoàng Anh - Frontend Developer. 2 năm kinh nghiệm ReactJS, TypeScript, JavaScript, responsive UI, Figma và REST API. Đã phát triển dashboard tuyển dụng và trang thương mại điện tử."
    },
    {
        "name": "Trần Đức Huy", "headline": "Data Analyst", "position": "Data Analyst",
        "summary": "Chuyên viên phân tích dữ liệu có 2 năm kinh nghiệm làm sạch dữ liệu, xây dựng báo cáo Power BI và phân tích chỉ số kinh doanh. Sử dụng tốt SQL, Excel và kỹ năng trình bày insight cho các phòng ban.",
        "years": 2, "location": "Đà Nẵng", "skills": ("SQL", "Power BI", "Excel", "Data Analysis"),
        "resume": "Trần Đức Huy - Data Analyst. 2 năm kinh nghiệm SQL, Power BI, Excel và phân tích dữ liệu. Đã xây dựng báo cáo doanh thu, tỷ lệ chuyển đổi và dashboard theo dõi KPI."
    },
    {
        "name": "Phạm Thùy Linh", "headline": "QA Tester", "position": "QA/QC Engineer",
        "summary": "QA Tester có 2 năm kinh nghiệm phân tích yêu cầu, thiết kế test case và kiểm thử chức năng cho ứng dụng web. Có tư duy phát hiện lỗi, theo dõi issue trên Jira và phối hợp chặt chẽ với nhóm phát triển.",
        "years": 2, "location": "Hà Nội", "skills": ("Quality Assurance", "Testing", "Jira", "Agile"),
        "resume": "Phạm Thùy Linh - QA Tester. 2 năm kinh nghiệm kiểm thử web, viết test case, regression test, Jira và Agile. Đã tham gia kiểm thử hệ thống quản lý nhân sự và tuyển dụng."
    },
    {
        "name": "Võ Ngọc Mai", "headline": "Digital Marketing Executive", "position": "Digital Marketing Specialist",
        "summary": "Chuyên viên Digital Marketing có 3 năm kinh nghiệm lập kế hoạch nội dung, SEO và quảng cáo đa kênh. Từng theo dõi ngân sách, phân tích hiệu quả chiến dịch và tối ưu tỷ lệ chuyển đổi.",
        "years": 3, "location": "Hồ Chí Minh", "skills": ("Digital Marketing", "SEO", "Content Marketing", "Google Ads"),
        "resume": "Võ Ngọc Mai - Digital Marketing Executive. 3 năm kinh nghiệm Digital Marketing, SEO, Content Marketing và Google Ads. Đã triển khai chiến dịch tuyển lead và tăng lượng truy cập tự nhiên."
    },
    {
        "name": "Đỗ Quốc Bảo", "headline": "Business Development Executive", "position": "Business Development Executive",
        "summary": "Chuyên viên phát triển kinh doanh có 4 năm kinh nghiệm tìm kiếm khách hàng B2B, tư vấn giải pháp và đàm phán hợp đồng. Có khả năng xây dựng pipeline, chăm sóc khách hàng và đạt chỉ tiêu doanh số.",
        "years": 4, "location": "Hồ Chí Minh", "skills": ("B2B Sales", "Sales", "Negotiation", "Customer Service"),
        "resume": "Đỗ Quốc Bảo - Business Development Executive. 4 năm kinh nghiệm B2B Sales, tư vấn giải pháp, đàm phán và chăm sóc khách hàng. Từng quản lý pipeline khách hàng doanh nghiệp và đạt KPI hàng quý."
    },
    {
        "name": "Nguyễn Thu Hà", "headline": "Financial Accountant", "position": "Kế toán tổng hợp",
        "summary": "Kế toán tổng hợp có 4 năm kinh nghiệm đối chiếu công nợ, lập báo cáo tài chính và kiểm soát chứng từ. Sử dụng tốt Excel, có tinh thần cẩn thận và tuân thủ quy trình kiểm toán nội bộ.",
        "years": 4, "location": "Hà Nội", "skills": ("Accounting", "Financial Analysis", "Excel", "Research"),
        "resume": "Nguyễn Thu Hà - Financial Accountant. 4 năm kinh nghiệm kế toán tổng hợp, đối chiếu công nợ, báo cáo tài chính và Excel. Đã phụ trách kiểm soát chứng từ và chuẩn bị hồ sơ quyết toán."
    },
    {
        "name": "Bùi Khánh Ngân", "headline": "Recruitment Specialist", "position": "Chuyên viên tuyển dụng",
        "summary": "Chuyên viên tuyển dụng có 3 năm kinh nghiệm xây dựng nguồn ứng viên, sàng lọc CV và điều phối phỏng vấn. Có khả năng trao đổi với hiring manager, quản lý pipeline và chăm sóc trải nghiệm ứng viên.",
        "years": 3, "location": "Hà Nội", "skills": ("Recruitment", "Communication", "Interviewing", "Time Management"),
        "resume": "Bùi Khánh Ngân - Recruitment Specialist. 3 năm kinh nghiệm tuyển dụng, sourcing, sàng lọc CV và điều phối phỏng vấn. Đã tuyển các vị trí IT, Sales và Marketing cho doanh nghiệp vừa."
    },
    {
        "name": "Lâm Gia Hân", "headline": "UI/UX Designer", "position": "UI/UX Designer",
        "summary": "UI/UX Designer có 2 năm kinh nghiệm nghiên cứu người dùng, xây dựng wireframe và thiết kế prototype trên Figma. Ưu tiên giao diện dễ sử dụng, nhất quán và có khả năng phối hợp cùng product team.",
        "years": 2, "location": "Đà Nẵng", "skills": ("UI/UX", "Figma", "Research", "Presentation"),
        "resume": "Lâm Gia Hân - UI/UX Designer. 2 năm kinh nghiệm nghiên cứu người dùng, wireframe, prototype và Figma. Đã thiết kế luồng ứng tuyển, quản lý hồ sơ và dashboard cho sản phẩm SaaS."
    },
]


def nfc(value: object) -> str:
    return unicodedata.normalize("NFC", str(value or "")).strip()


def sql(value: object) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def ts(value: datetime) -> str:
    return value.strftime("%Y-%m-%d %H:%M:%S")


def list_value(value: str) -> list[str]:
    try:
        parsed = ast.literal_eval(value or "[]")
        return [nfc(item) for item in parsed if nfc(item)]
    except (ValueError, SyntaxError):
        return []


def category(title: str) -> str:
    lowered = nfc(title).lower()
    for words, result in CATEGORY_RULES:
        if any(word in lowered for word in words):
            return result
    return "OTHER"


def job_type(title: str, contract: str = "") -> str:
    text = (nfc(title) + " " + nfc(contract)).lower()
    if "intern" in text or "thực tập" in text:
        return "INTERNSHIP"
    if "part-time" in text or "bán thời gian" in text:
        return "PART_TIME"
    if "remote" in text:
        return "REMOTE"
    return "FULL_TIME"


def salary(value: str) -> tuple[int | None, int | None]:
    numbers = re.findall(r"\d+(?:[.,]\d+)?", nfc(value).replace(",", "."))
    if not numbers:
        return None, None
    parsed = [float(item) for item in numbers[:2]]
    multiplier = 1_000_000 if "triệu" in nfc(value).lower() or "m" in nfc(value).lower() else 1
    low = int(parsed[0] * multiplier)
    high = int((parsed[1] if len(parsed) > 1 else parsed[0]) * multiplier)
    return low, high


def source_jobs() -> list[dict[str, str]]:
    jobs: list[dict[str, str]] = []
    with (RAW / "topcv" / "topcv_jobs.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            title = nfc(row.get("title"))
            company = nfc(row.get("company"))
            if title and company:
                jobs.append({
                    "title": title[:200], "company": company[:150],
                    "location": nfc(row.get("location"))[:100] or "Việt Nam",
                    "experience": nfc(row.get("experience")),
                    "salary": nfc(row.get("salary")), "url": nfc(row.get("url")),
                    "date": nfc(row.get("date_posted")),
                })
    return jobs


def vietjobs_context() -> dict[str, dict[str, str]]:
    context: dict[str, dict[str, str]] = {}
    with (RAW / "VietJobs_sample.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            title = nfc(row.get("job_title"))
            if title:
                context.setdefault(title.lower(), {
                    "description": nfc(row.get("description")),
                    "requirements": nfc(row.get("requirements_text")),
                    "benefits": ", ".join(list_value(row.get("benefits", ""))),
                })
    return context


def insert(table: str, columns: list[str], rows: list[list[object]]) -> str:
    lines = [f"INSERT INTO {table} ({', '.join(columns)}) VALUES"]
    values = ["(" + ", ".join(sql(item) for item in row) + ")" for row in rows]
    return "\n".join(lines + [",\n".join(values) + ";"])


def generate_candidate_pdfs() -> int:
    pdf_dir = OUT / "cv_pdfs"
    backend_pdf_dir = ROOT.parent / "hirify-backend" / "uploads" / "resumes"
    workspace_pdf_dir = ROOT.parent / "uploads" / "resumes"
    pdf_dir.mkdir(parents=True, exist_ok=True)
    backend_pdf_dir.mkdir(parents=True, exist_ok=True)
    workspace_pdf_dir.mkdir(parents=True, exist_ok=True)
    font_path = Path(r"C:\Windows\Fonts\arial.ttf")
    bold_font_path = Path(r"C:\Windows\Fonts\arialbd.ttf")
    if not font_path.exists() or not bold_font_path.exists():
        raise RuntimeError("Arial Unicode fonts are required to generate Vietnamese PDFs")
    pdfmetrics.registerFont(TTFont("HirifyArial", str(font_path)))
    pdfmetrics.registerFont(TTFont("HirifyArialBold", str(bold_font_path)))

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("CvTitle", parent=styles["Title"], fontName="HirifyArialBold",
                                 fontSize=20, leading=24, textColor=colors.HexColor("#153e75"),
                                 alignment=TA_LEFT, spaceAfter=4)
    heading_style = ParagraphStyle("CvHeading", parent=styles["Heading2"], fontName="HirifyArialBold",
                                   fontSize=12, leading=15, textColor=colors.HexColor("#153e75"),
                                   spaceBefore=10, spaceAfter=4)
    body_style = ParagraphStyle("CvBody", parent=styles["BodyText"], fontName="HirifyArial",
                                fontSize=10, leading=14, spaceAfter=4)
    small_style = ParagraphStyle("CvSmall", parent=body_style, fontSize=9, leading=12,
                                 textColor=colors.HexColor("#444444"))

    created = 0
    for profile_id in range(1, 44):
        if profile_id == 2:
            continue
        archetype = CANDIDATE_ARCHETYPES[(profile_id - 1) % len(CANDIDATE_ARCHETYPES)]
        path = pdf_dir / f"candidate-{profile_id}.pdf"
        document = SimpleDocTemplate(str(path), pagesize=A4, rightMargin=18 * mm,
                                     leftMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                                     title=f"CV - {archetype['name']}", author="Hirify Demo Data")
        story = [
            Paragraph(archetype["name"], title_style),
            Paragraph(archetype["position"], heading_style),
            Paragraph(f"{archetype['location']} | {archetype['years']} năm kinh nghiệm | "
                      f"Email: candidate{profile_id}@hirify.vn", small_style),
            Spacer(1, 5 * mm),
            Paragraph("TÓM TẮT NĂNG LỰC", heading_style),
            Paragraph(archetype["summary"], body_style),
            Paragraph("KỸ NĂNG CHUYÊN MÔN", heading_style),
            Table([[Paragraph(archetype["skills"][0], body_style), Paragraph(archetype["skills"][1], body_style)],
                   [Paragraph(archetype["skills"][2], body_style), Paragraph(archetype["skills"][3], body_style)]],
                  colWidths=[(A4[0] - 36 * mm) / 2] * 2, repeatRows=0,
                  style=TableStyle([
                      ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#eef5ff")),
                      ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#9bbce3")),
                      ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#c8d8ea")),
                      ("VALIGN", (0, 0), (-1, -1), "TOP"),
                      ("LEFTPADDING", (0, 0), (-1, -1), 8),
                      ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                  ])),
            Paragraph("KINH NGHIỆM & DỰ ÁN TIÊU BIỂU", heading_style),
            Paragraph(archetype["resume"].split(". ", 1)[-1], body_style),
            Paragraph("HỌC VẤN", heading_style),
            Paragraph("Đại học tại Việt Nam - chuyên ngành phù hợp với vị trí ứng tuyển.", body_style),
            Paragraph("Ghi chú: CV synthetic phục vụ kiểm thử nền tảng Hirify, không đại diện cho người thật.",
                      small_style),
        ]
        document.build(story)
        shutil.copyfile(path, backend_pdf_dir / path.name)
        shutil.copyfile(path, workspace_pdf_dir / path.name)
        created += 1
    return created


def build() -> str:
    OUT.mkdir(parents=True, exist_ok=True)
    source = source_jobs()
    context = vietjobs_context()
    selected = source[:150]
    companies: list[str] = []
    for row in source:
        if row["company"] not in companies:
            companies.append(row["company"])
        if len(companies) == 35:
            break
    if len(companies) < 30:
        raise RuntimeError("TopCV source did not provide at least 30 distinct companies")
    selected = [row for row in source if row["company"] in companies][:120]

    lines = [
        "-- Hirify demo seed generated from database-seed/raw/ public source files.",
        "-- Source-derived: companies, job titles, locations, salary, experience, URLs.",
        "-- Synthetic demo: accounts, candidate profiles/CVs, applications, interviews, chats.",
        "BEGIN;",
    ]
    lines.append(insert("roles", ["id", "name", "description"], [
        [1, "ROLE_ADMIN", "System administrator"], [2, "ROLE_RECRUITER", "Recruiter"],
        [3, "ROLE_CANDIDATE", "Job candidate"],
    ]))

    users = [
        [1, "admin@hirify.vn", PASSWORD, "Hirify Administrator", "0900000001", None, 1, True, None, ts(NOW), ts(NOW)],
        [2, "recruiter@hirify.vn", PASSWORD, "Nguyễn Minh Anh", "0900000002", None, 2, True, None, ts(NOW), ts(NOW)],
        [3, "hr.pending@hirify.vn", PASSWORD, "Trần Thị Hương", "0900000003", None, 2, True, None, ts(NOW), ts(NOW)],
        [4, "candidate@hirify.vn", PASSWORD, "Lê Minh Quân", "0900000004", None, 3, True, None, ts(NOW), ts(NOW)],
        [5, "candidate.empty@hirify.vn", PASSWORD, "Phạm Gia Bảo", "0900000005", None, 3, True, None, ts(NOW), ts(NOW)],
        [6, "locked@hirify.vn", PASSWORD, "Tài khoản kiểm thử bị khóa", "0900000006", None, 3, False, None, ts(NOW), ts(NOW)],
    ]
    for index in range(7, 47):
        archetype = CANDIDATE_ARCHETYPES[(index - 7) % len(CANDIDATE_ARCHETYPES)]
        users.append([index, f"candidate{index - 6}@hirify.vn", PASSWORD, archetype["name"],
                      f"091{index:07d}", None, 3, True, None, ts(NOW), ts(NOW)])
    for company_id in range(2, 36):
        users.append([45 + company_id, f"hr.company{company_id:02d}@hirify.vn", PASSWORD,
                      f"Quản lý HR công ty {company_id:02d}", f"092{company_id:07d}", None, 2,
                      True, None, ts(NOW), ts(NOW)])
    lines.append(insert("users", ["id", "email", "password", "full_name", "phone_number", "avatar_url", "role_id", "is_active", "refresh_token", "created_at", "updated_at"], users))

    company_rows = []
    for index, name in enumerate(companies, 1):
        status = "APPROVED" if index <= 30 else ("PENDING" if index <= 33 else "REJECTED")
        company_rows.append([index, name, None, None, f"{selected[index - 1]['location']}, Việt Nam",
                             f"Công ty xuất hiện trong dữ liệu tin tuyển dụng TopCV. Bản ghi seed phục vụ demo Hirify.",
                             "51-200", status, ts(NOW - timedelta(days=index)), ts(NOW)])
    lines.append(insert("companies", ["id", "name", "logo_url", "website", "address", "description", "company_size", "status", "created_at", "updated_at"], company_rows))
    company_recruiters = [
        [1, 2, 1, "MAIN_HR", "APPROVED", ts(NOW), ts(NOW)],
        [2, 3, 1, "HR", "PENDING", ts(NOW), ts(NOW)],
    ]
    for company_id in range(2, 36):
        company_status = "APPROVED" if company_id <= 30 else ("PENDING" if company_id <= 33 else "REJECTED")
        company_recruiters.append([company_id + 1, 45 + company_id, company_id, "MAIN_HR",
                                   company_status, ts(NOW), ts(NOW)])
    lines.append(insert("company_recruiters", ["id", "recruiter_id", "company_id", "role", "status", "created_at", "updated_at"], company_recruiters))

    skills = [[index, name, group] for index, (name, group) in enumerate(SKILL_CATALOG, 1)]
    lines.append(insert("skills", ["id", "name", "category"], skills))

    job_rows, job_skill_rows = [], []
    for index, row in enumerate(selected, 1):
        low, high = salary(row["salary"])
        title = row["title"]
        details = context.get(title.lower(), {})
        description = details.get("description") or f"Vị trí {title} tại {row['company']}, làm việc tại {row['location']}."
        requirements = details.get("requirements") or f"Kinh nghiệm yêu cầu: {row['experience'] or 'không yêu cầu'}."
        benefits = details.get("benefits") or "Môi trường chuyên nghiệp, cơ hội phát triển và chế độ theo quy định."
        status = ["PUBLISHED", "PUBLISHED", "PUBLISHED", "PENDING_APPROVAL", "DRAFT", "CLOSED", "REJECTED"][index % 7]
        if index <= 3:
            status = "PUBLISHED"
        if index == 4:
            title = "Việc nhẹ lương cao - nạp tiền để nhận việc"
            status = "PENDING_APPROVAL"
            description += " Cảnh báo kiểm duyệt: yêu cầu nạp tiền trước khi nhận việc."
        job_rows.append([index, title, description, requirements, benefits, "Junior" if "junior" in title.lower() else "Middle",
                         row["location"], category(title), job_type(title), low, high, status,
                         date(2026, 12, 31) - timedelta(days=index % 60), ((index - 1) % 35) + 1,
                         ts(NOW - timedelta(days=index)), ts(NOW)])
        words = re.findall(r"[a-zA-ZÀ-ỹ][a-zA-ZÀ-ỹ+#./-]{1,}", title.lower())
        chosen = [s[0] for s in SKILL_CATALOG if any(s[0].lower() in word or word in s[0].lower() for word in words)]
        chosen += ["Communication", "Teamwork"] if not chosen else ["Communication"]
        for skill_name in dict.fromkeys(chosen) :
            skill_id = next((skill[0] for skill in skills if skill[1] == skill_name), 1)
            job_skill_rows.append([index, skill_id])
    lines.append(insert("jobs", ["id", "title", "description", "requirements", "benefits", "level", "location", "category", "job_type", "min_salary", "max_salary", "status", "deadline", "company_id", "created_at", "updated_at"], job_rows))
    lines.append(insert("job_skills", ["job_id", "skill_id"], job_skill_rows))

    profiles = []
    for profile_id, user_id in enumerate(range(4, 47), 1):
        empty = user_id == 5
        archetype = CANDIDATE_ARCHETYPES[(profile_id - 1) % len(CANDIDATE_ARCHETYPES)]
        profiles.append([profile_id, user_id, None if empty else archetype["headline"],
                         None if empty else archetype["position"], None if empty else archetype["summary"],
                         None if empty else archetype["years"], None if empty else archetype["location"],
                         None if empty else f"/api/v1/resumes/files/candidate-{profile_id}.pdf", ts(NOW), ts(NOW)])
    lines.append(insert("candidate_profiles", ["id", "user_id", "headline", "desired_position", "summary", "experience_years", "location", "resume_url", "created_at", "updated_at"], profiles))
    candidate_skill_rows = []
    for profile_id in range(1, 44):
        if profile_id == 2:
            continue
        archetype = CANDIDATE_ARCHETYPES[(profile_id - 1) % len(CANDIDATE_ARCHETYPES)]
        skill_ids = [next(skill[0] for skill in skills if skill[1] == skill_name)
                     for skill_name in archetype["skills"]]
        for skill_id in dict.fromkeys(skill_ids):
            candidate_skill_rows.append([profile_id, skill_id])
    lines.append(insert("candidate_skills", ["candidate_id", "skill_id"], candidate_skill_rows))

    resumes = []
    for profile_id in range(1, 44):
        if profile_id == 2:
            continue
        archetype = CANDIDATE_ARCHETYPES[(profile_id - 1) % len(CANDIDATE_ARCHETYPES)]
        resumes.append([profile_id, f"CV ứng viên demo {profile_id}", f"/api/v1/resumes/files/candidate-{profile_id}.pdf",
                        f"candidate-{profile_id}.pdf", f"candidate-{profile_id}.pdf", "application/pdf", 125000 + profile_id,
                        profile_id == 1, profile_id,
                        archetype["resume"],
                        "SUCCESS", ts(NOW - timedelta(days=profile_id)), ts(NOW)])
    lines.append(insert("resumes", ["id", "title", "file_url", "original_file_name", "stored_file_name", "content_type", "file_size", "is_default", "candidate_id", "extracted_text", "parsing_status", "created_at", "updated_at"], resumes))
    lines.append(insert("cv_security_checks", ["id", "resume_id", "risk_level", "malicious_score", "scan_details", "is_auto_blocked", "created_at", "updated_at"], [
        [1, 1, "SAFE", 0.01, "Synthetic demo scan: no suspicious indicators.", False, ts(NOW), ts(NOW)],
        [2, 4, "SUSPICIOUS", 0.72, "Synthetic demo scan for moderation workflow.", True, ts(NOW), ts(NOW)],
    ]))

    applications = []
    for index in range(1, 31):
        applications.append([index, index, ((index - 1) % 20) + 1,
                             "Đơn ứng tuyển demo được tạo để kiểm thử quy trình tuyển dụng.",
                             f"/api/v1/resumes/files/candidate-{((index - 1) % 20) + 1}.pdf",
                             ["PENDING", "REVIEWING", "INTERVIEW", "ACCEPTED", "REJECTED"][index % 5],
                             ts(NOW - timedelta(days=index)), ts(NOW)])
    lines.append(insert("applications", ["id", "job_id", "candidate_id", "cover_letter", "resume_url", "status", "created_at", "updated_at"], applications))
    lines.append(insert("interviews", ["id", "application_id", "interview_time", "location_or_link", "interviewer_name", "notes", "status", "created_at", "updated_at"], [
        [1, 3, ts(NOW + timedelta(days=3)), "https://meet.google.com/hirify-demo", "Nguyễn Minh Anh", "Synthetic demo interview.", "SCHEDULED", ts(NOW), ts(NOW)],
        [2, 8, ts(NOW - timedelta(days=4)), "Phòng họp demo A", "Nguyễn Minh Anh", "Synthetic completed interview.", "COMPLETED", ts(NOW - timedelta(days=8)), ts(NOW)],
    ]))
    lines.append(insert("saved_jobs", ["id", "user_id", "job_id", "created_at", "updated_at"], [
        [1, 4, 1, ts(NOW), ts(NOW)], [2, 4, 7, ts(NOW), ts(NOW)], [3, 8, 3, ts(NOW), ts(NOW)],
    ]))

    messages = [
        {"sender": "USER", "content": "Tìm việc Java Backend tại Hà Nội"},
        {"sender": "AI", "content": "Bạn có thể xem các vị trí Java Backend đang được tuyển dụng."},
    ]
    lines.append(insert("chat_sessions", ["id", "user_id", "title", "messages", "created_at", "updated_at"], [
        [1, 4, "Tìm việc phù hợp", json.dumps(messages, ensure_ascii=False), ts(NOW), ts(NOW)],
    ]))
    lines.append(insert("chat_messages", ["id", "session_id", "sender", "content", "feedback", "feedback_note", "created_at", "updated_at"], [
        [1, 1, "USER", messages[0]["content"], None, None, ts(NOW), ts(NOW)],
        [2, 1, "AI", messages[1]["content"], "GOOD", "Synthetic demo feedback.", ts(NOW), ts(NOW)],
    ]))

    serial_tables = ["roles", "users", "companies", "company_recruiters", "skills", "jobs", "candidate_profiles", "resumes",
                     "cv_security_checks", "applications", "interviews", "saved_jobs", "chat_sessions", "chat_messages"]
    for table in serial_tables:
        lines.append(f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), COALESCE(MAX(id), 1), true) FROM {table};")
    lines.append("COMMIT;")
    return "\n\n".join(lines) + "\n"


def main() -> None:
    content = build()
    pdf_count = generate_candidate_pdfs()
    seed = OUT / "02_hirify_full_seed.sql"
    seed.write_text(content, encoding="utf-8")
    shutil.copyfile(seed, OUT / "03_hirify_backup.sql")
    (OUT / "01_schema_check.sql").write_text(
        """-- Read-only compatibility checks for PostgreSQL.
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('roles','users','skills','companies','company_recruiters',
    'candidate_profiles','candidate_skills','resumes','cv_security_checks','jobs',
    'job_skills','applications','interviews','saved_jobs','chat_sessions','chat_messages')
ORDER BY table_name;
""", encoding="utf-8")
    (OUT / "HUONG_DAN_BAO_VE_VA_TAI_KHOAN_TEST.md").write_text(
        f"""# Hướng dẫn bảo vệ và tài khoản test

## Import

```powershell
$env:PGPASSWORD = "root"
$env:PGCLIENTENCODING = "UTF8"
$psql = "C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe"

# Xóa schema/data cũ trước khi import lại
& $psql -h localhost -p 5432 -U postgres -d jobportal_db `
  -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Tạo lại schema rồi nạp seed
& $psql -h localhost -p 5432 -U postgres -d jobportal_db `
  -v ON_ERROR_STOP=1 `
  -f "C:\\Users\\ADMIN\\Documents\\backend\\hirify-backend\\src\\main\\resources\\schema.sql"

& $psql -h localhost -p 5432 -U postgres -d jobportal_db `
  -v ON_ERROR_STOP=1 `
  -f "C:\\Users\\ADMIN\\Documents\\backend\\database-seed\\output\\02_hirify_full_seed.sql"
```

Nếu PowerShell báo `psql is not recognized`, dùng đúng đường dẫn đầy đủ ở
trên hoặc chạy script trong DBeaver. Không chạy riêng seed lần thứ hai trên
database đã có dữ liệu, vì các khóa ID mẫu sẽ bị trùng. `PGCLIENTENCODING=UTF8`
giúp giữ nguyên tiếng Việt. Tệp `03_hirify_backup.sql` giống hệt bản import
chính. Chạy `01_schema_check.sql` trước khi import để kiểm tra 16 bảng bắt buộc.

## Tài khoản demo

Mật khẩu chung: `12345678`

| Vai trò | Email | Ghi chú |
|---|---|---|
| Admin | admin@hirify.vn | Duyệt công ty/tin tuyển dụng, kiểm tra CV |
| Recruiter MAIN_HR | recruiter@hirify.vn | Công ty đã duyệt |
| Recruiter HR | hr.pending@hirify.vn | Thành viên HR chờ duyệt |
| HR từng công ty | `hr.company02@hirify.vn` đến `hr.company35@hirify.vn` | Mỗi công ty có một MAIN_HR riêng; mật khẩu chung |
| Candidate | candidate@hirify.vn | Có hồ sơ, CV, đơn, lịch phỏng vấn, việc lưu, chat |
| Candidate cold start | candidate.empty@hirify.vn | Hồ sơ và CV trống |
| Locked account | locked@hirify.vn | `is_active = false` |

## Kịch bản

1. Public: xem danh sách tin và lọc theo địa điểm/ngành.
2. Candidate: đăng nhập, xem AI Matching, lưu việc, ứng tuyển và mở AI Chat.
3. Recruiter: xem ứng viên, cập nhật trạng thái và lịch phỏng vấn.
4. Admin: duyệt tin `PENDING_APPROVAL`, xử lý tin có nội dung “nạp tiền”.
5. CV Security: kiểm tra bản ghi `SAFE` và `SUSPICIOUS`.

Tin tuyển dụng, công ty, địa điểm, lương, kinh nghiệm và URL được lấy từ các
file nguồn trong `raw/`. Tài khoản, ứng viên, CV, chat, đơn ứng tuyển, lịch
phỏng vấn và security scan là dữ liệu synthetic phục vụ demo, không đại diện
cho người thật hoặc sự kiện thật. Đã tạo {pdf_count} file CV PDF synthetic
trong `database-seed/output/cv_pdfs/`; ứng viên cold-start không có file CV.
Các file tương ứng cũng được đồng bộ vào `hirify-backend/uploads/resumes/` và
`uploads/resumes/` ở thư mục gốc để tương thích khi backend được khởi động từ
hai thư mục khác nhau.
""", encoding="utf-8")


if __name__ == "__main__":
    main()
