-- ============================================================
-- HIRIFY - POSTGRESQL DEVELOPMENT SEED DATA
-- Chạy thủ công, không tự động chạy khi Spring Boot khởi động.
-- ============================================================

-- ============================================================
-- 1. ROLES
-- ============================================================

INSERT INTO roles (name, description)
VALUES
    ('ROLE_ADMIN', 'Quản trị viên hệ thống'),
    ('ROLE_RECRUITER', 'Nhà tuyển dụng'),
    ('ROLE_CANDIDATE', 'Ứng viên tìm việc')
ON CONFLICT (name)
DO UPDATE SET description = EXCLUDED.description;


-- ============================================================
-- 2. SKILLS
-- ============================================================

-- INFORMATION TECHNOLOGY
INSERT INTO skills (name, category)
VALUES
    ('Java', 'INFORMATION_TECHNOLOGY'),
    ('Spring Boot', 'INFORMATION_TECHNOLOGY'),
    ('Spring Security', 'INFORMATION_TECHNOLOGY'),
    ('JPA', 'INFORMATION_TECHNOLOGY'),
    ('Hibernate', 'INFORMATION_TECHNOLOGY'),
    ('RESTful API', 'INFORMATION_TECHNOLOGY'),
    ('Microservices', 'INFORMATION_TECHNOLOGY'),
    ('PostgreSQL', 'INFORMATION_TECHNOLOGY'),
    ('MySQL', 'INFORMATION_TECHNOLOGY'),
    ('MongoDB', 'INFORMATION_TECHNOLOGY'),
    ('Redis', 'INFORMATION_TECHNOLOGY'),
    ('Docker', 'INFORMATION_TECHNOLOGY'),
    ('Kubernetes', 'INFORMATION_TECHNOLOGY'),
    ('AWS', 'INFORMATION_TECHNOLOGY'),
    ('Git', 'INFORMATION_TECHNOLOGY'),
    ('GitHub', 'INFORMATION_TECHNOLOGY'),
    ('CI/CD', 'INFORMATION_TECHNOLOGY'),
    ('Linux', 'INFORMATION_TECHNOLOGY'),
    ('Python', 'INFORMATION_TECHNOLOGY'),
    ('Django', 'INFORMATION_TECHNOLOGY'),
    ('FastAPI', 'INFORMATION_TECHNOLOGY'),
    ('JavaScript', 'INFORMATION_TECHNOLOGY'),
    ('TypeScript', 'INFORMATION_TECHNOLOGY'),
    ('ReactJS', 'INFORMATION_TECHNOLOGY'),
    ('Next.js', 'INFORMATION_TECHNOLOGY'),
    ('Vue.js', 'INFORMATION_TECHNOLOGY'),
    ('Node.js', 'INFORMATION_TECHNOLOGY'),
    ('HTML', 'INFORMATION_TECHNOLOGY'),
    ('CSS', 'INFORMATION_TECHNOLOGY'),
    ('Tailwind CSS', 'INFORMATION_TECHNOLOGY'),
    ('Unit Testing', 'INFORMATION_TECHNOLOGY'),
    ('Selenium', 'INFORMATION_TECHNOLOGY'),
    ('Agile/Scrum', 'INFORMATION_TECHNOLOGY'),
    ('Data Structures', 'INFORMATION_TECHNOLOGY'),
    ('Algorithms', 'INFORMATION_TECHNOLOGY')
    ON CONFLICT (name)
    DO UPDATE SET category = EXCLUDED.category; 

-- BUSINESS
INSERT INTO skills (name, category)
VALUES
    ('Business Analysis', 'BUSINESS'),
    ('Requirement Analysis', 'BUSINESS'),
    ('Business Process Modeling', 'BUSINESS'),
    ('Stakeholder Management', 'BUSINESS'),
    ('Strategic Planning', 'BUSINESS'),
    ('Market Research', 'BUSINESS'),
    ('Sales', 'BUSINESS'),
    ('B2B Sales', 'BUSINESS'),
    ('B2C Sales', 'BUSINESS'),
    ('Negotiation', 'BUSINESS'),
    ('CRM', 'BUSINESS'),
    ('Account Management', 'BUSINESS'),
    ('Product Management', 'BUSINESS'),
    ('Operations Management', 'BUSINESS')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;

-- MARKETING
INSERT INTO skills (name, category)
VALUES
    ('Digital Marketing', 'MARKETING'),
    ('Content Marketing', 'MARKETING'),
    ('Content Writing', 'MARKETING'),
    ('SEO', 'MARKETING'),
    ('SEM', 'MARKETING'),
    ('Google Ads', 'MARKETING'),
    ('Facebook Ads', 'MARKETING'),
    ('TikTok Ads', 'MARKETING'),
    ('Social Media Marketing', 'MARKETING'),
    ('Email Marketing', 'MARKETING'),
    ('Marketing Analytics', 'MARKETING'),
    ('Google Analytics', 'MARKETING'),
    ('Branding', 'MARKETING'),
    ('Copywriting', 'MARKETING'),
    ('Campaign Management', 'MARKETING'),
    ('Community Management', 'MARKETING')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;

-- FINANCE
INSERT INTO skills (name, category)
VALUES
    ('Financial Analysis', 'FINANCE'),
    ('Financial Modeling', 'FINANCE'),
    ('Accounting', 'FINANCE'),
    ('Corporate Finance', 'FINANCE'),
    ('Investment Analysis', 'FINANCE'),
    ('Risk Management', 'FINANCE'),
    ('Budgeting', 'FINANCE'),
    ('Forecasting', 'FINANCE'),
    ('Auditing', 'FINANCE'),
    ('Taxation', 'FINANCE'),
    ('Banking Operations', 'FINANCE'),
    ('Financial Reporting', 'FINANCE'),
    ('Valuation', 'FINANCE'),
    ('Credit Analysis', 'FINANCE'),
    ('Portfolio Management', 'FINANCE')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;

-- DESIGN
INSERT INTO skills (name, category)
VALUES
    ('UI Design', 'DESIGN'),
    ('UX Design', 'DESIGN'),
    ('UX Research', 'DESIGN'),
    ('Figma', 'DESIGN'),
    ('Adobe Photoshop', 'DESIGN'),
    ('Adobe Illustrator', 'DESIGN'),
    ('Adobe XD', 'DESIGN'),
    ('Graphic Design', 'DESIGN'),
    ('Typography', 'DESIGN'),
    ('Wireframing', 'DESIGN'),
    ('Prototyping', 'DESIGN'),
    ('Design System', 'DESIGN'),
    ('Branding Design', 'DESIGN'),
    ('Motion Graphics', 'DESIGN'),
    ('Video Editing', 'DESIGN')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;

-- HUMAN RESOURCES
INSERT INTO skills (name, category)
VALUES
    ('Recruitment', 'HUMAN_RESOURCES'),
    ('Talent Acquisition', 'HUMAN_RESOURCES'),
    ('Interviewing', 'HUMAN_RESOURCES'),
    ('Candidate Screening', 'HUMAN_RESOURCES'),
    ('Employer Branding', 'HUMAN_RESOURCES'),
    ('HR Operations', 'HUMAN_RESOURCES'),
    ('Payroll', 'HUMAN_RESOURCES'),
    ('Compensation & Benefits', 'HUMAN_RESOURCES'),
    ('Performance Management', 'HUMAN_RESOURCES'),
    ('Training & Development', 'HUMAN_RESOURCES'),
    ('Employee Relations', 'HUMAN_RESOURCES'),
    ('Labor Law', 'HUMAN_RESOURCES'),
    ('HRIS', 'HUMAN_RESOURCES'),
    ('Onboarding', 'HUMAN_RESOURCES')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;

-- OTHER / GENERAL SKILLS
INSERT INTO skills (name, category)
VALUES
    ('English', 'OTHER'),
    ('Communication', 'OTHER'),
    ('Teamwork', 'OTHER'),
    ('Problem Solving', 'OTHER'),
    ('Critical Thinking', 'OTHER'),
    ('Leadership', 'OTHER'),
    ('Time Management', 'OTHER'),
    ('Presentation', 'OTHER'),
    ('Research', 'OTHER'),
    ('Microsoft Office', 'OTHER'),
    ('Microsoft Excel', 'OTHER'),
    ('Power BI', 'OTHER'),
    ('Customer Service', 'OTHER'),
    ('Data Analysis', 'OTHER'),
    ('Project Management', 'OTHER')
ON CONFLICT (name)
DO UPDATE SET category = EXCLUDED.category;



-- ============================================================
-- 3. COMPANIES
-- ============================================================

INSERT INTO companies (
    name, website, address, description,
    company_size, created_at, updated_at
)
SELECT
    v.name,
    v.website,
    v.address,
    v.description,
    v.company_size,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    VALUES
        (
            'NovaTech Solutions',
            'https://novatech.example',
            'Cầu Giấy, Hà Nội',
            'Công ty phát triển phần mềm và giải pháp công nghệ.',
            '201-500 nhân viên'
        ),
        (
            'BrightPath Consulting',
            'https://brightpath.example',
            'Nam Từ Liêm, Hà Nội',
            'Doanh nghiệp tư vấn kinh doanh và phát triển sản phẩm.',
            '51-200 nhân viên'
        ),
        (
            'MarketSpark Vietnam',
            'https://marketspark.example',
            'Đống Đa, Hà Nội',
            'Công ty chuyên về digital marketing và truyền thông.',
            '51-200 nhân viên'
        ),
        (
            'Finora Capital',
            'https://finora.example',
            'Hoàn Kiếm, Hà Nội',
            'Doanh nghiệp hoạt động trong lĩnh vực tài chính và phân tích đầu tư.',
            '201-500 nhân viên'
        ),
        (
            'PixelCraft Studio',
            'https://pixelcraft.example',
            'Thanh Xuân, Hà Nội',
            'Studio chuyên thiết kế sản phẩm số và nhận diện thương hiệu.',
            '11-50 nhân viên'
        ),
        (
            'PeopleFirst HR',
            'https://peoplefirst.example',
            'Hai Bà Trưng, Hà Nội',
            'Doanh nghiệp cung cấp dịch vụ tuyển dụng và quản trị nhân sự.',
            '51-200 nhân viên'
        )
) AS v(name, website, address, description, company_size)
WHERE NOT EXISTS (
    SELECT 1
    FROM companies c
    WHERE LOWER(c.name) = LOWER(v.name)
);


-- ============================================================
-- 4. COMPANY RECRUITERS
-- ============================================================

INSERT INTO company_recruiters (
    recruiter_id,
    company_id,
    role,
    status,
    created_at,
    updated_at
)
SELECT
    u.id,
    c.id,
    v.company_role,
    'APPROVED',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    VALUES
        ('shoplanphuonggpt@gmail.com', 'NovaTech Solutions', 'MAIN_HR'),
        ('shoplanphuonggpt@gmail.com', 'PixelCraft Studio', 'MAIN_HR'),

        ('haluong123@GMAIL.COM', 'MarketSpark Vietnam', 'MAIN_HR'),

        ('hdangng@gmail.com', 'Finora Capital', 'MAIN_HR'),

        ('hdangng004@gmail.com', 'BrightPath Consulting', 'MAIN_HR'),
        ('hdangng004@gmail.com', 'PeopleFirst HR', 'MAIN_HR')
) AS v(email, company_name, company_role)
JOIN users u
    ON LOWER(u.email) = LOWER(v.email)
JOIN companies c
    ON c.name = v.company_name
ON CONFLICT (company_id, recruiter_id)
DO UPDATE SET
    role = EXCLUDED.role,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;


-- ============================================================
-- 5. CANDIDATE PROFILES
-- Chỉ tạo nếu candidate chưa có profile.
-- Không ghi đè profile hiện tại.
-- ============================================================

INSERT INTO candidate_profiles (
    user_id,
    headline,
    summary,
    experience_years,
    location,
    created_at,
    updated_at
)
SELECT
    u.id,
    v.headline,
    v.summary,
    v.experience_years,
    'Hà Nội',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    VALUES
        (
            'hdangng04@gmail.com',
            'Java Backend Developer',
            'Ứng viên định hướng phát triển Backend với Java và Spring Boot.',
            2
        ),
        (
            '123123@gmail.com',
            'Digital Marketing Executive',
            'Ứng viên định hướng Digital Marketing và Content Marketing.',
            1
        )
) AS v(email, headline, summary, experience_years)
JOIN users u
    ON LOWER(u.email) = LOWER(v.email)
ON CONFLICT (user_id)
DO NOTHING;


-- ============================================================
-- 6. CANDIDATE SKILLS
-- ============================================================

INSERT INTO candidate_skills (candidate_id, skill_id)
SELECT
    cp.id,
    s.id
FROM (
    VALUES
        ('hdangng04@gmail.com', 'Java'),
        ('hdangng04@gmail.com', 'Spring Boot'),
        ('hdangng04@gmail.com', 'PostgreSQL'),
        ('hdangng04@gmail.com', 'RESTful API'),
        ('hdangng04@gmail.com', 'Docker'),
        ('hdangng04@gmail.com', 'Git'),
        ('hdangng04@gmail.com', 'English'),
        ('hdangng04@gmail.com', 'Teamwork'),

        ('123123@gmail.com', 'Digital Marketing'),
        ('123123@gmail.com', 'Content Marketing'),
        ('123123@gmail.com', 'Content Writing'),
        ('123123@gmail.com', 'SEO'),
        ('123123@gmail.com', 'Google Ads'),
        ('123123@gmail.com', 'Social Media Marketing'),
        ('123123@gmail.com', 'Google Analytics'),
        ('123123@gmail.com', 'Communication')
) AS v(email, skill_name)
JOIN users u
    ON LOWER(u.email) = LOWER(v.email)
JOIN candidate_profiles cp
    ON cp.user_id = u.id
JOIN skills s
    ON s.name = v.skill_name
ON CONFLICT DO NOTHING;


-- ============================================================
-- 7. JOBS
-- ============================================================

INSERT INTO jobs (
    title,
    description,
    requirements,
    benefits,
    level,
    location,
    category,
    job_type,
    min_salary,
    max_salary,
    status,
    deadline,
    company_id,
    created_at,
    updated_at
)
SELECT
    v.title,
    v.description,
    v.requirements,
    v.benefits,
    v.level,
    v.location,
    v.category,
    v.job_type,
    v.min_salary,
    v.max_salary,
    v.status,
    v.deadline,
    c.id,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    VALUES

        (
            'Java Backend Developer',
            'Phát triển và bảo trì các dịch vụ backend.',
            'Java, Spring Boot, REST API và cơ sở dữ liệu.',
            'Thưởng hiệu suất, bảo hiểm và đào tạo chuyên môn.',
            'Middle',
            'Hà Nội',
            'INFORMATION_TECHNOLOGY',
            'FULL_TIME',
            18000000::numeric,
            32000000::numeric,
            'PUBLISHED',
            DATE '2026-12-31',
            'NovaTech Solutions'
        ),

        (
            'React Frontend Developer',
            'Phát triển giao diện web cho các sản phẩm số.',
            'ReactJS, JavaScript, HTML và CSS.',
            'Review lương định kỳ và môi trường linh hoạt.',
            'Junior',
            'Hà Nội',
            'INFORMATION_TECHNOLOGY',
            'FULL_TIME',
            15000000::numeric,
            26000000::numeric,
            'PUBLISHED',
            DATE '2026-12-20',
            'NovaTech Solutions'
        ),

        (
            'DevOps Engineer',
            'Xây dựng và vận hành hạ tầng triển khai ứng dụng.',
            'Docker, Kubernetes, Linux và CI/CD.',
            'Hỗ trợ chứng chỉ chuyên môn.',
            'Middle',
            'Hà Nội',
            'INFORMATION_TECHNOLOGY',
            'FULL_TIME',
            25000000::numeric,
            40000000::numeric,
            'DRAFT',
            DATE '2027-01-15',
            'NovaTech Solutions'
        ),

        (
            'Business Analyst',
            'Phân tích yêu cầu và phối hợp giữa khách hàng và đội phát triển.',
            'Business Analysis, Requirement Analysis và giao tiếp.',
            'Đào tạo nội bộ và lộ trình nghề nghiệp rõ ràng.',
            'Middle',
            'Hà Nội',
            'BUSINESS',
            'FULL_TIME',
            18000000::numeric,
            30000000::numeric,
            'PUBLISHED',
            DATE '2026-12-25',
            'BrightPath Consulting'
        ),

        (
            'Sales Executive',
            'Tìm kiếm và phát triển khách hàng doanh nghiệp.',
            'Sales, B2B Sales, CRM và Negotiation.',
            'Lương thưởng theo hiệu quả kinh doanh.',
            'Junior',
            'Hà Nội',
            'BUSINESS',
            'FULL_TIME',
            12000000::numeric,
            25000000::numeric,
            'PUBLISHED',
            DATE '2026-12-28',
            'BrightPath Consulting'
        ),

        (
            'Digital Marketing Executive',
            'Triển khai các chiến dịch digital marketing đa kênh.',
            'Digital Marketing, Google Ads và Social Media.',
            'Thưởng KPI và ngân sách đào tạo.',
            'Junior',
            'Hà Nội',
            'MARKETING',
            'FULL_TIME',
            14000000::numeric,
            24000000::numeric,
            'PUBLISHED',
            DATE '2026-12-30',
            'MarketSpark Vietnam'
        ),

        (
            'SEO Content Specialist',
            'Xây dựng nội dung chuẩn SEO.',
            'SEO, Content Writing và Google Analytics.',
            'Làm việc linh hoạt và thưởng nội dung.',
            'Junior',
            'Hà Nội',
            'MARKETING',
            'FULL_TIME',
            12000000::numeric,
            20000000::numeric,
            'PUBLISHED',
            DATE '2026-12-15',
            'MarketSpark Vietnam'
        ),

        (
            'Financial Analyst',
            'Phân tích báo cáo và xây dựng mô hình tài chính.',
            'Financial Analysis, Financial Modeling và Excel.',
            'Thưởng hiệu suất và đào tạo chuyên môn.',
            'Junior',
            'Hà Nội',
            'FINANCE',
            'FULL_TIME',
            17000000::numeric,
            30000000::numeric,
            'PUBLISHED',
            DATE '2027-01-10',
            'Finora Capital'
        ),

        (
            'Credit Analyst',
            'Phân tích hồ sơ tín dụng và đánh giá rủi ro.',
            'Credit Analysis, Risk Management và Excel.',
            'Bảo hiểm đầy đủ và thưởng hiệu quả.',
            'Junior',
            'Hà Nội',
            'FINANCE',
            'FULL_TIME',
            15000000::numeric,
            25000000::numeric,
            'PUBLISHED',
            DATE '2026-12-31',
            'Finora Capital'
        ),

        (
            'UI UX Designer',
            'Thiết kế trải nghiệm và giao diện cho sản phẩm số.',
            'Figma, UI Design, UX Design và Prototyping.',
            'Ngân sách học tập và thiết bị làm việc.',
            'Middle',
            'Hà Nội',
            'DESIGN',
            'FULL_TIME',
            18000000::numeric,
            30000000::numeric,
            'PUBLISHED',
            DATE '2026-12-22',
            'PixelCraft Studio'
        ),

        (
            'Graphic Designer',
            'Thiết kế ấn phẩm và nhận diện thương hiệu.',
            'Photoshop, Illustrator và Graphic Design.',
            'Môi trường sáng tạo và thưởng dự án.',
            'Junior',
            'Hà Nội',
            'DESIGN',
            'FULL_TIME',
            13000000::numeric,
            22000000::numeric,
            'PUBLISHED',
            DATE '2026-12-18',
            'PixelCraft Studio'
        ),

        (
            'Talent Acquisition Specialist',
            'Thực hiện tuyển dụng và xây dựng nguồn ứng viên.',
            'Recruitment, Interviewing và Candidate Screening.',
            'Thưởng tuyển dụng và đào tạo nghiệp vụ.',
            'Junior',
            'Hà Nội',
            'HUMAN_RESOURCES',
            'FULL_TIME',
            14000000::numeric,
            22000000::numeric,
            'PUBLISHED',
            DATE '2026-12-27',
            'PeopleFirst HR'
        ),

        (
            'HR Operations Executive',
            'Quản lý hồ sơ nhân sự và hoạt động HR.',
            'HR Operations, Payroll và Labor Law.',
            'Bảo hiểm và chế độ đào tạo.',
            'Junior',
            'Hà Nội',
            'HUMAN_RESOURCES',
            'FULL_TIME',
            13000000::numeric,
            20000000::numeric,
            'CLOSED',
            DATE '2026-11-30',
            'PeopleFirst HR'
        )

) AS v(
    title,
    description,
    requirements,
    benefits,
    level,
    location,
    category,
    job_type,
    min_salary,
    max_salary,
    status,
    deadline,
    company_name
)
JOIN companies c
    ON c.name = v.company_name
WHERE NOT EXISTS (
    SELECT 1
    FROM jobs j
    WHERE j.title = v.title
      AND j.company_id = c.id
);


-- ============================================================
-- 8. JOB SKILLS
-- ============================================================

INSERT INTO job_skills (job_id, skill_id)
SELECT
    j.id,
    s.id
FROM (
    VALUES

        ('Java Backend Developer', 'NovaTech Solutions', 'Java'),
        ('Java Backend Developer', 'NovaTech Solutions', 'Spring Boot'),
        ('Java Backend Developer', 'NovaTech Solutions', 'PostgreSQL'),
        ('Java Backend Developer', 'NovaTech Solutions', 'RESTful API'),
        ('Java Backend Developer', 'NovaTech Solutions', 'Docker'),
        ('Java Backend Developer', 'NovaTech Solutions', 'Git'),

        ('React Frontend Developer', 'NovaTech Solutions', 'ReactJS'),
        ('React Frontend Developer', 'NovaTech Solutions', 'JavaScript'),
        ('React Frontend Developer', 'NovaTech Solutions', 'HTML'),
        ('React Frontend Developer', 'NovaTech Solutions', 'CSS'),
        ('React Frontend Developer', 'NovaTech Solutions', 'Tailwind CSS'),

        ('DevOps Engineer', 'NovaTech Solutions', 'Docker'),
        ('DevOps Engineer', 'NovaTech Solutions', 'Kubernetes'),
        ('DevOps Engineer', 'NovaTech Solutions', 'Linux'),
        ('DevOps Engineer', 'NovaTech Solutions', 'CI/CD'),
        ('DevOps Engineer', 'NovaTech Solutions', 'AWS'),

        ('Business Analyst', 'BrightPath Consulting', 'Business Analysis'),
        ('Business Analyst', 'BrightPath Consulting', 'Requirement Analysis'),
        ('Business Analyst', 'BrightPath Consulting', 'Stakeholder Management'),
        ('Business Analyst', 'BrightPath Consulting', 'Communication'),

        ('Sales Executive', 'BrightPath Consulting', 'Sales'),
        ('Sales Executive', 'BrightPath Consulting', 'B2B Sales'),
        ('Sales Executive', 'BrightPath Consulting', 'Negotiation'),
        ('Sales Executive', 'BrightPath Consulting', 'CRM'),

        ('Digital Marketing Executive', 'MarketSpark Vietnam', 'Digital Marketing'),
        ('Digital Marketing Executive', 'MarketSpark Vietnam', 'Google Ads'),
        ('Digital Marketing Executive', 'MarketSpark Vietnam', 'Facebook Ads'),
        ('Digital Marketing Executive', 'MarketSpark Vietnam', 'Social Media Marketing'),
        ('Digital Marketing Executive', 'MarketSpark Vietnam', 'Marketing Analytics'),

        ('SEO Content Specialist', 'MarketSpark Vietnam', 'SEO'),
        ('SEO Content Specialist', 'MarketSpark Vietnam', 'Content Writing'),
        ('SEO Content Specialist', 'MarketSpark Vietnam', 'Content Marketing'),
        ('SEO Content Specialist', 'MarketSpark Vietnam', 'Google Analytics'),

        ('Financial Analyst', 'Finora Capital', 'Financial Analysis'),
        ('Financial Analyst', 'Finora Capital', 'Financial Modeling'),
        ('Financial Analyst', 'Finora Capital', 'Microsoft Excel'),
        ('Financial Analyst', 'Finora Capital', 'Data Analysis'),
        ('Financial Analyst', 'Finora Capital', 'Power BI'),

        ('Credit Analyst', 'Finora Capital', 'Credit Analysis'),
        ('Credit Analyst', 'Finora Capital', 'Risk Management'),
        ('Credit Analyst', 'Finora Capital', 'Microsoft Excel'),
        ('Credit Analyst', 'Finora Capital', 'Financial Analysis'),

        ('UI UX Designer', 'PixelCraft Studio', 'UI Design'),
        ('UI UX Designer', 'PixelCraft Studio', 'UX Design'),
        ('UI UX Designer', 'PixelCraft Studio', 'Figma'),
        ('UI UX Designer', 'PixelCraft Studio', 'Wireframing'),
        ('UI UX Designer', 'PixelCraft Studio', 'Prototyping'),

        ('Graphic Designer', 'PixelCraft Studio', 'Graphic Design'),
        ('Graphic Designer', 'PixelCraft Studio', 'Adobe Photoshop'),
        ('Graphic Designer', 'PixelCraft Studio', 'Adobe Illustrator'),
        ('Graphic Designer', 'PixelCraft Studio', 'Branding Design'),

        ('Talent Acquisition Specialist', 'PeopleFirst HR', 'Recruitment'),
        ('Talent Acquisition Specialist', 'PeopleFirst HR', 'Talent Acquisition'),
        ('Talent Acquisition Specialist', 'PeopleFirst HR', 'Interviewing'),
        ('Talent Acquisition Specialist', 'PeopleFirst HR', 'Candidate Screening'),
        ('Talent Acquisition Specialist', 'PeopleFirst HR', 'Employer Branding'),

        ('HR Operations Executive', 'PeopleFirst HR', 'HR Operations'),
        ('HR Operations Executive', 'PeopleFirst HR', 'Payroll'),
        ('HR Operations Executive', 'PeopleFirst HR', 'Labor Law'),
        ('HR Operations Executive', 'PeopleFirst HR', 'Employee Relations')

) AS v(job_title, company_name, skill_name)
JOIN companies c
    ON c.name = v.company_name
JOIN jobs j
    ON j.company_id = c.id
   AND j.title = v.job_title
JOIN skills s
    ON s.name = v.skill_name
ON CONFLICT DO NOTHING;


-- ============================================================
-- 9. APPLICATIONS
-- Không seed CV PDF.
-- ============================================================

INSERT INTO applications (
    job_id,
    candidate_id,
    cover_letter,
    resume_url,
    status,
    created_at,
    updated_at
)
SELECT
    j.id,
    cp.id,
    v.cover_letter,
    NULL,
    v.status,
    v.created_at,
    v.created_at
FROM (
    VALUES

        (
            'hdangng04@gmail.com',
            'Java Backend Developer',
            'NovaTech Solutions',
            'Tôi muốn ứng tuyển vị trí Java Backend Developer.',
            'INTERVIEW',
            TIMESTAMP '2026-09-20 09:00:00'
        ),

        (
            'hdangng04@gmail.com',
            'React Frontend Developer',
            'NovaTech Solutions',
            'Tôi quan tâm đến vị trí Frontend Developer.',
            'PENDING',
            TIMESTAMP '2026-10-05 10:00:00'
        ),

        (
            'hdangng04@gmail.com',
            'Business Analyst',
            'BrightPath Consulting',
            'Tôi muốn thử sức ở vị trí Business Analyst.',
            'REVIEWING',
            TIMESTAMP '2026-10-10 14:00:00'
        ),

        (
            '123123@gmail.com',
            'Digital Marketing Executive',
            'MarketSpark Vietnam',
            'Tôi có kinh nghiệm triển khai các chiến dịch marketing.',
            'INTERVIEW',
            TIMESTAMP '2026-09-25 09:30:00'
        ),

        (
            '123123@gmail.com',
            'SEO Content Specialist',
            'MarketSpark Vietnam',
            'Tôi có kinh nghiệm SEO và xây dựng nội dung.',
            'ACCEPTED',
            TIMESTAMP '2026-10-02 11:00:00'
        ),

        (
            '123123@gmail.com',
            'Sales Executive',
            'BrightPath Consulting',
            'Tôi muốn phát triển kinh nghiệm trong lĩnh vực kinh doanh.',
            'PENDING',
            TIMESTAMP '2026-10-15 13:00:00'
        )

) AS v(
    candidate_email,
    job_title,
    company_name,
    cover_letter,
    status,
    created_at
)
JOIN users u
    ON LOWER(u.email) = LOWER(v.candidate_email)
JOIN candidate_profiles cp
    ON cp.user_id = u.id
JOIN companies c
    ON c.name = v.company_name
JOIN jobs j
    ON j.company_id = c.id
   AND j.title = v.job_title
WHERE NOT EXISTS (
    SELECT 1
    FROM applications a
    WHERE a.job_id = j.id
      AND a.candidate_id = cp.id
);

