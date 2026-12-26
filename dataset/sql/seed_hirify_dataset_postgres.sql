-- =============================================================================
-- HIRIFY DATASET SEED SCRIPT (POSTGRESQL)
-- Tương thích 100% CSDL hiện tại. CHỈ CHỨA LỆNH INSERT (NO DDL: NO DROP/CREATE/ALTER)
-- Mật khẩu chung của các tài khoản mẫu: Password123!
-- =============================================================================

-- 1. ROLES
INSERT INTO roles (name, description) VALUES
  ('ROLE_ADMIN', 'Quản trị viên hệ thống'),
  ('ROLE_RECRUITER', 'Nhà tuyển dụng'),
  ('ROLE_CANDIDATE', 'Ứng viên tìm việc')
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;

-- 2. SKILLS (70 kỹ năng công nghệ chuẩn hóa)
INSERT INTO skills (id, name, category) VALUES
  (1, 'Java', 'INFORMATION_TECHNOLOGY'),
  (2, 'Python', 'INFORMATION_TECHNOLOGY'),
  (3, 'JavaScript', 'INFORMATION_TECHNOLOGY'),
  (4, 'TypeScript', 'INFORMATION_TECHNOLOGY'),
  (5, 'C#', 'INFORMATION_TECHNOLOGY'),
  (6, 'C++', 'INFORMATION_TECHNOLOGY'),
  (7, 'Go', 'INFORMATION_TECHNOLOGY'),
  (8, 'PHP', 'INFORMATION_TECHNOLOGY'),
  (9, 'Dart', 'INFORMATION_TECHNOLOGY'),
  (10, 'SQL', 'INFORMATION_TECHNOLOGY'),
  (11, 'Spring Boot', 'INFORMATION_TECHNOLOGY'),
  (12, 'Spring Security', 'INFORMATION_TECHNOLOGY'),
  (13, 'Hibernate', 'INFORMATION_TECHNOLOGY'),
  (14, 'Node.js', 'INFORMATION_TECHNOLOGY'),
  (15, 'Express.js', 'INFORMATION_TECHNOLOGY'),
  (16, 'NestJS', 'INFORMATION_TECHNOLOGY'),
  (17, 'Django', 'INFORMATION_TECHNOLOGY'),
  (18, 'FastAPI', 'INFORMATION_TECHNOLOGY'),
  (19, '.NET Core', 'INFORMATION_TECHNOLOGY'),
  (20, 'Laravel', 'INFORMATION_TECHNOLOGY'),
  (21, 'ReactJS', 'INFORMATION_TECHNOLOGY'),
  (22, 'Next.js', 'INFORMATION_TECHNOLOGY'),
  (23, 'Vue.js', 'INFORMATION_TECHNOLOGY'),
  (24, 'HTML', 'INFORMATION_TECHNOLOGY'),
  (25, 'CSS', 'INFORMATION_TECHNOLOGY'),
  (26, 'Tailwind CSS', 'INFORMATION_TECHNOLOGY'),
  (27, 'Redux', 'INFORMATION_TECHNOLOGY'),
  (28, 'Flutter', 'INFORMATION_TECHNOLOGY'),
  (29, 'React Native', 'INFORMATION_TECHNOLOGY'),
  (30, 'PostgreSQL', 'INFORMATION_TECHNOLOGY'),
  (31, 'MySQL', 'INFORMATION_TECHNOLOGY'),
  (32, 'MongoDB', 'INFORMATION_TECHNOLOGY'),
  (33, 'Redis', 'INFORMATION_TECHNOLOGY'),
  (34, 'SQL Server', 'INFORMATION_TECHNOLOGY'),
  (35, 'Oracle Database', 'INFORMATION_TECHNOLOGY'),
  (36, 'Docker', 'INFORMATION_TECHNOLOGY'),
  (37, 'Kubernetes', 'INFORMATION_TECHNOLOGY'),
  (38, 'AWS', 'INFORMATION_TECHNOLOGY'),
  (39, 'CI/CD', 'INFORMATION_TECHNOLOGY'),
  (40, 'Linux', 'INFORMATION_TECHNOLOGY'),
  (41, 'Git', 'INFORMATION_TECHNOLOGY'),
  (42, 'GitHub', 'INFORMATION_TECHNOLOGY'),
  (43, 'Apache Spark', 'INFORMATION_TECHNOLOGY'),
  (44, 'Apache Kafka', 'INFORMATION_TECHNOLOGY'),
  (45, 'Apache Airflow', 'INFORMATION_TECHNOLOGY'),
  (46, 'Pandas', 'INFORMATION_TECHNOLOGY'),
  (47, 'Power BI', 'OTHER'),
  (48, 'Data Analysis', 'OTHER'),
  (49, 'Machine Learning', 'INFORMATION_TECHNOLOGY'),
  (50, 'Deep Learning', 'INFORMATION_TECHNOLOGY'),
  (51, 'PyTorch', 'INFORMATION_TECHNOLOGY'),
  (52, 'TensorFlow', 'INFORMATION_TECHNOLOGY'),
  (53, 'Manual Testing', 'INFORMATION_TECHNOLOGY'),
  (54, 'Automation Testing', 'INFORMATION_TECHNOLOGY'),
  (55, 'Selenium', 'INFORMATION_TECHNOLOGY'),
  (56, 'Postman', 'INFORMATION_TECHNOLOGY'),
  (57, 'JIRA', 'INFORMATION_TECHNOLOGY'),
  (58, 'Unit Testing', 'INFORMATION_TECHNOLOGY'),
  (59, 'RESTful API', 'INFORMATION_TECHNOLOGY'),
  (60, 'Microservices', 'INFORMATION_TECHNOLOGY'),
  (61, 'Agile/Scrum', 'INFORMATION_TECHNOLOGY'),
  (62, 'Data Structures', 'INFORMATION_TECHNOLOGY'),
  (63, 'Algorithms', 'INFORMATION_TECHNOLOGY'),
  (64, 'UI Design', 'DESIGN'),
  (65, 'UX Design', 'DESIGN'),
  (66, 'Figma', 'DESIGN'),
  (67, 'Business Analysis', 'BUSINESS'),
  (68, 'Requirement Analysis', 'BUSINESS'),
  (69, 'Microsoft Excel', 'OTHER'),
  (70, 'English', 'OTHER')
ON CONFLICT (name) DO UPDATE SET category = EXCLUDED.category;

-- 3. COMPANIES (20 Doanh nghiệp IT thực tế)
INSERT INTO companies (id, name, website, address, description, company_size, status, created_at, updated_at) VALUES
  (1, 'Công ty TNHH Phần mềm FPT (FPT Software)', 'https://fptsoftware.com', 'Tòa nhà FPT, Phố Duy Tân, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội', 'FPT Software là công ty thành viên thuộc Tập đoàn FPT, nhà cung cấp dịch vụ công nghệ thông tin và chuyển đổi số hàng đầu Đông Nam Á với hơn 30.000 kỹ sư tại 30 quốc gia.', '10000+ nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 'Tổng Công ty Giải pháp Doanh nghiệp Viettel (Viettel Solutions)', 'https://viettel.vn', 'Số 1 Trần Hữu Dực, Phường Mỹ Đình 2, Quận Nam Từ Liêm, Hà Nội', 'Viettel Solutions là đơn vị nòng cốt của Tập đoàn Công nghiệp - Viễn thông Quân đội trong việc triển khai các dự án chuyển đổi số cho chính phủ, tổ chức và doanh nghiệp lớn.', '5000-10000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 'Công ty Cổ phần VNG (VNG Corporation)', 'https://vng.com.vn', 'VNG Campus, Đường số 13, Khu chế xuất Tân Thuận, Phường Tân Thuận Đông, Quận 7, TP. Hồ Chí Minh', 'VNG là kỳ lân công nghệ đầu tiên tại Việt Nam, phát triển hệ sinh thái sản phẩm phục vụ hơn 100 triệu người dùng gồm Zalo, VNGGames, ZaloPay và VNG Cloud.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 'Công ty Cổ phần Dịch vụ Di động Trực tuyến (MoMo / M_Service)', 'https://momo.vn', 'Tòa nhà Phú Mỹ Hưng, Số 8 Hoàng Văn Thái, Phường Tân Phú, Quận 7, TP. Hồ Chí Minh', 'MoMo là kỳ lân Fintech số 1 Việt Nam, cung cấp siêu ứng dụng tài chính và dịch vụ thanh toán không tiền mặt cho hơn 30 triệu người dùng và 300.000 đối tác bán lẻ.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 'Công ty Cổ phần One Mount Group (One Mount)', 'https://onemount.com', 'Tòa nhà T26, KĐT Times City, 458 Minh Khai, Phường Vĩnh Tuy, Quận Hai Bà Trưng, Hà Nội', 'One Mount là hệ sinh thái công nghệ hàng đầu Việt Nam sở hữu các nền tảng VinShop, VinID và OneHousing, hợp tác chiến lược cùng Techcombank và Vingroup.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 'Ngân hàng Thương mại Cổ phần Kỹ Thương Việt Nam (Techcombank)', 'https://techcombank.com', 'Số 6 Quang Trung, Phường Trần Hưng Đạo, Quận Hoàn Kiếm, Hà Nội', 'Techcombank là một trong những ngân hàng cổ phần lớn nhất Việt Nam, dẫn đầu chiến lược chuyển đổi số với khoản đầu tư hàng trăm triệu USD vào hạ tầng Cloud, Big Data và AI.', '10000+ nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 'Ngân hàng Thương mại Cổ phần Việt Nam Thịnh Vượng (VPBank)', 'https://vpbank.com.vn', 'Số 89 Láng Hạ, Phường Láng Hạ, Quận Đống Đa, Hà Nội', 'VPBank là ngân hàng TMCP hàng đầu Việt Nam có tốc độ số hóa mạnh mẽ với ngân hàng số VPBank NEO và hạ tầng công nghệ Microservices hiện đại.', '10000+ nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (8, 'Ngân hàng Thương mại Cổ phần Quân Đội (MBBank)', 'https://mbbank.com.vn', 'Tòa nhà MB Bank, Số 18 Lê Văn Lương, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội', 'MBBank là ngân hàng trực thuộc Bộ Quốc phòng, tiên phong chuyển đổi số với ứng dụng App MBBank đạt hàng chục triệu người dùng tích cực và nền tảng giao dịch tự động hóa.', '10000+ nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 'Công ty TNHH KMS Technology Việt Nam (KMS Technology)', 'https://kms-technology.com', 'Số 2 Tản Viên, Phường 2, Quận Tân Bình, TP. Hồ Chí Minh', 'KMS Technology là doanh nghiệp dịch vụ phần mềm quốc tế thành lập năm 2009, chuyên phát triển sản phẩm phần mềm (Software Product Engineering), kiểm thử phần mềm và ứng dụng AI.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 'Công ty TNHH NashTech Việt Nam (NashTech)', 'https://nashtechglobal.com', 'Tòa nhà E.Town 1, 364 Cộng Hòa, Phường 13, Quận Tân Bình, TP. Hồ Chí Minh', 'NashTech thuộc tập đoàn Harvey Nash (Anh Quốc), là doanh nghiệp gia công và giải pháp công nghệ lớn với hơn 20 năm phát triển tại Việt Nam trong lĩnh vực Cloud, .NET và Data.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 'Công ty TNHH Giải pháp Phần mềm TMA (TMA Solutions)', 'https://tmasolutions.com', 'Công viên phần mềm Quang Trung, Phường Tân Chánh Hiệp, Quận 12, TP. Hồ Chí Minh', 'TMA Solutions thành lập năm 1997, là một trong những công ty công nghệ phần mềm hàng đầu Việt Nam với hơn 4.000 kỹ sư phục vụ khách hàng trên 30 quốc gia.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 'Công ty TNHH CMC Global (Tập đoàn Công nghệ CMC)', 'https://cmcglobal.com.vn', 'Tòa nhà CMC, Phố Duy Tân, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội', 'CMC Global là đơn vị quốc tế của Tập đoàn CMC, cung cấp dịch vụ chuyển đổi số, phát triển phần mềm và dịch vụ điện toán đám mây cho thị trường Nhật Bản, Hàn Quốc và APAC.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 'Công ty Cổ phần Rikkeisoft (RikkeiSoft)', 'https://rikkeisoft.com', 'Tầng 21 Tòa nhà Handico, Đường Phạm Hùng, Phường Mễ Trì, Quận Nam Từ Liêm, Hà Nội', 'Rikkeisoft là doanh nghiệp công nghệ thông tin chuyên phát triển giải pháp phần mềm cho khách hàng Nhật Bản, Mỹ và khu vực châu Á với đội ngũ hơn 2.500 kỹ sư phần mềm.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 'Công ty TNHH Phát triển Phần mềm Orient (Orient Software)', 'https://orientsoftware.com', 'Tầng 5 Tòa nhà Suite 5.8, 364 Cộng Hòa, Phường 13, Quận Tân Bình, TP. Hồ Chí Minh', 'Orient Software là công ty phần mềm chất lượng cao với các trung tâm phát triển tại TP.HCM và Đà Nẵng, phục vụ các đối tác công nghệ tại Bắc Mỹ, châu Âu và Úc.', '201-500 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 'Công ty TNHH Axon Active Việt Nam (Axon Active)', 'https://axonactive.com', 'Tòa nhà Hải Âu, 39B Trường Sơn, Phường 4, Quận Tân Bình, TP. Hồ Chí Minh', 'Axon Active là doanh nghiệp phát triển phần mềm vốn Thụy Sĩ, tiên phong áp dụng triệt để văn hóa Agile/Scrum vào xây dựng sản phẩm chất lượng cao tại Việt Nam.', '501-1000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 'Công ty Cổ phần Nghiên cứu và Ứng dụng Trí tuệ Nhân tạo VinAI (VinAI)', 'https://vinai.io', 'Tòa nhà Symphony, Chu Huy Mân, Phường Phúc Lợi, Quận Long Biên, Hà Nội', 'VinAI thuộc Tập đoàn Vingroup, là viện nghiên cứu trí tuệ nhân tạo tư nhân hàng đầu thế giới trong bảng xếp hạng AI Research, chuyên phát triển Smart Mobility và Generative AI.', '201-500 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 'Công ty Cổ phần Tiki (Tiki Corporation)', 'https://tiki.vn', 'Tòa nhà Viettel Complex, 285 Cách Mạng Tháng Tám, Phường 12, Quận 10, TP. Hồ Chí Minh', 'Tiki là sàn thương mại điện tử đáng tin cậy hàng đầu Việt Nam với hạ tầng logistics TikiNOW và công nghệ tìm kiếm, gợi ý sản phẩm dựa trên Big Data.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 'Công ty TNHH Shopee Việt Nam (Shopee)', 'https://shopee.vn', 'Tòa nhà Saigon Centre 2, 67 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Shopee thuộc Tập đoàn Sea Limited, là sàn thương mại điện tử dẫn đầu thị phần tại Đông Nam Á và Việt Nam với hệ thống phân tán phục vụ hàng triệu giao dịch mỗi phút.', '5000-10000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 'Công ty Công nghệ Thông tin VNPT (VNPT-IT)', 'https://vnpt.com.vn', 'Số 57 Huỳnh Thúc Kháng, Phường Láng Hạ, Quận Đống Đa, Hà Nội', 'VNPT-IT là trụ cột nghiên cứu phát triển phần mềm của Tập đoàn Bưu chính Viễn thông Việt Nam, đơn vị xây dựng Trục liên thông văn bản quốc gia và Cổng dịch vụ công quốc gia.', '1000-5000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 'Khối Sản phẩm Zalo - Công ty Cổ phần VNG (Zalo)', 'https://zalo.me', 'Tòa nhà VNG Campus, Đường số 13, KCX Tân Thuận, Quận 7, TP. Hồ Chí Minh', 'Zalo là nền tảng nhắn tin và gọi điện thoại số 1 Việt Nam với hơn 75 triệu người dùng thường xuyên hàng tháng, sở hữu phòng nghiên cứu Zalo AI Lab chuyên sâu NLP tiếng Việt.', '501-1000 nhân viên', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, updated_at = CURRENT_TIMESTAMP;

-- 4. USERS (Tài khoản Quản trị viên, Nhà tuyển dụng và 20 Ứng viên mẫu)
-- Tài khoản Admin mặc định (tự tránh xung đột id = 1 nếu hệ thống đã bootstrap Admin trước đó)
INSERT INTO users (id, email, password, full_name, phone_number, role_id, is_active, created_at, updated_at) VALUES (
  CASE WHEN EXISTS (SELECT 1 FROM users WHERE id = 1 AND email <> 'admin@hirify.vn')
       THEN COALESCE((SELECT id FROM users WHERE email = 'admin@hirify.vn'), GREATEST(COALESCE((SELECT MAX(id) FROM users), 0), 220) + 1)
       ELSE 1 END,
  'admin@hirify.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Quản Trị Viên Hệ Thống', '0901111111',
  (SELECT id FROM roles WHERE name = 'ROLE_ADMIN'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = CURRENT_TIMESTAMP;

INSERT INTO users (id, email, password, full_name, phone_number, role_id, is_active, created_at, updated_at) VALUES
  (101, 'hr@fptsoftware.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR FPT Software', '0902220001', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (102, 'hr@viettelsolutions.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Viettel Solutions', '0902220002', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (103, 'hr@vngcorporation.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR VNG Corporation', '0902220003', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (104, 'hr@momo.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR MoMo', '0902220004', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (105, 'hr@onemountgroup.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR One Mount Group', '0902220005', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (106, 'hr@techcombank.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Techcombank', '0902220006', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (107, 'hr@vpbank.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR VPBank', '0902220007', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (108, 'hr@mbbank.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR MBBank', '0902220008', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (109, 'hr@kmstechnology.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR KMS Technology', '0902220009', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (110, 'hr@nashtech.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR NashTech', '0902220010', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (111, 'hr@tmasolutions.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR TMA Solutions', '0902220011', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (112, 'hr@cmcglobal.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR CMC Global', '0902220012', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (113, 'hr@rikkeisoft.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR RikkeiSoft', '0902220013', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (114, 'hr@orientsoftware.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Orient Software', '0902220014', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (115, 'hr@axonactive.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Axon Active', '0902220015', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (116, 'hr@vinairesearch.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR VinAI Research', '0902220016', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (117, 'hr@tiki.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Tiki', '0902220017', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (118, 'hr@shopeevietnam.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Shopee Vietnam', '0902220018', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (119, 'hr@vnptit.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR VNPT-IT', '0902220019', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (120, 'hr@zalovng.com.vn', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'HR Zalo (VNG)', '0902220020', (SELECT id FROM roles WHERE name = 'ROLE_RECRUITER'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (201, 'nguyenvanan.dev@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Nguyễn Văn An', '0981123456', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (202, 'tranthibich.fe@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Trần Thị Bích', '0982234567', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (203, 'lehoanglong.dev@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Lê Hoàng Long', '0983345678', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (204, 'phamminhduc.de@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Phạm Minh Đức', '0984456789', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (205, 'dothuthao.da@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Đỗ Thu Thảo', '0985567890', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (206, 'vudinhtuan.devops@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Vũ Đình Tuấn', '0986678901', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (207, 'hoanghaiyen.qa@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Hoàng Hải Yến', '0987789012', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (208, 'buiquoctrong.mobile@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Bùi Quốc Trọng', '0988890123', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (209, 'nguyenhainam.dotnet@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Nguyễn Hải Nam', '0989901234', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (210, 'phanthanhhuong.ba@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Phan Thanh Hương', '0981012345', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (211, 'ngovankhiem.py@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Ngô Văn Khiêm', '0982123456', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (212, 'dangquynhtrang.uiux@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Đặng Quỳnh Trang', '0983234567', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (213, 'trinhminhquan.ai@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Trịnh Minh Quân', '0984345678', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (214, 'luongquochuy.php@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Lương Quốc Huy', '0985456789', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (215, 'tathimaianh.fresher@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Tạ Thị Mai Anh', '0986567890', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (216, 'duongvanhung.techlead@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Dương Văn Hùng', '0987678901', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (217, 'maithiphuonglinh.intern@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Mai Thị Phương Linh', '0988789012', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (218, 'dinhquangkhai.go@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Đinh Quang Khải', '0989890123', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (219, 'doanthaomy.autoqa@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Đoàn Thảo My', '0980901234', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (220, 'caovanbach.intern@gmail.com', '$2y$10$jjPuiRsMVJZpMg.tCA1NDuQqLTxES37e.yTVHlOQnnKatIt9nHxq.', 'Cao Văn Bách', '0981901234', (SELECT id FROM roles WHERE name = 'ROLE_CANDIDATE'), TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = CURRENT_TIMESTAMP;

-- 5. COMPANY RECRUITERS
INSERT INTO company_recruiters (id, recruiter_id, company_id, role, status, created_at, updated_at) VALUES
  (1, 101, 1, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 102, 2, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 103, 3, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 104, 4, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 105, 5, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 106, 6, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 107, 7, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (8, 108, 8, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 109, 9, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 110, 10, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 111, 11, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 112, 12, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 113, 13, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 114, 14, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 115, 15, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 116, 16, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 117, 17, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 118, 18, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 119, 19, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 120, 20, 'MAIN_HR', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (company_id, recruiter_id) DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP;

-- 6. CANDIDATE PROFILES (20 Hồ sơ ứng viên mẫu)
INSERT INTO candidate_profiles (id, user_id, headline, desired_position, summary, experience_years, location, resume_url, created_at, updated_at) VALUES
  (1, 201, 'Java Backend Developer', 'Java Backend Developer', 'Lập trình viên Java Backend với 2 năm kinh nghiệm thực chiến phát triển các hệ thống dịch vụ RESTful API bằng Spring Boot và CSDL MySQL. Nắm vững tư duy lập trình hướng đối tượng OOP, kiến trúc phân tầng (Controller-Service-Repository), tối ưu hóa truy vấn CSDL và sử dụng thành thạo Git trong quy trình phối hợp nhóm Agile/Scrum.', 2, 'Hà Nội', '/api/v1/resumes/files/candidate-1.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 202, 'Frontend ReactJS Developer', 'Frontend Developer', 'Lập trình viên Frontend có hơn 1 năm kinh nghiệm phát triển giao diện web với ReactJS, TypeScript và Tailwind CSS. Có thế mạnh về việc chuyển đổi bản vẽ Figma thành giao diện chuẩn xác, tối ưu hóa trải nghiệm người dùng và responsive trên đa thiết bị.', 1, 'Hà Nội', '/api/v1/resumes/files/candidate-2.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 203, 'Fullstack Developer (Node.js & ReactJS)', 'Fullstack Developer', 'Kỹ sư phần mềm Fullstack có 2 năm kinh nghiệm làm chủ hệ sinh thái JavaScript/TypeScript với Node.js, Express, ReactJS và MongoDB. Khả năng phát triển trọn vẹn sản phẩm từ thiết kế CSDL đến hiện thực hóa giao diện.', 2, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-3.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 204, 'Senior Data Engineer', 'Data Engineer', 'Kỹ sư dữ liệu với 3 năm kinh nghiệm xây dựng các đường ống dữ liệu (ETL pipelines) quy mô lớn bằng Python, Apache Spark, Airflow và PostgreSQL. Thành thạo lập mô hình dữ liệu Data Lakehouse trên AWS.', 3, 'Hà Nội', '/api/v1/resumes/files/candidate-4.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 205, 'Data Analyst (BI & Business Analytics)', 'Data Analyst', 'Chuyên viên phân tích dữ liệu có 1 năm kinh nghiệm trong lĩnh vực thương mại và bán lẻ. Kỹ năng thành thạo về viết truy vấn SQL phức tạp, xử lý dữ liệu với Python (Pandas) và thiết kế báo cáo trực quan trên Power BI.', 1, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-5.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 206, 'DevOps & Cloud Engineer', 'DevOps Engineer', 'Kỹ sư DevOps có 3 năm kinh nghiệm thiết lập quy trình tự động hóa CI/CD, quản trị hạ tầng container với Docker và Kubernetes trên nền tảng AWS. Thành thạo cấu hình máy chủ Linux và tự động hóa với Git.', 3, 'Hà Nội', '/api/v1/resumes/files/candidate-6.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 207, 'Software QA Engineer (Manual & API Testing)', 'Software Tester', 'Kỹ sư kiểm thử phần mềm cẩn thận, có kỹ năng thiết kế Test Case, kiểm thử chức năng và kiểm thử API bằng Postman. Nắm chắc quy trình theo dõi lỗi trên Jira và kiến thức cơ sở dữ liệu SQL phục vụ đối soát dữ liệu.', 1, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-7.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (8, 208, 'Mobile Developer (Flutter / Dart)', 'Mobile Developer', 'Lập trình viên ứng dụng di động với hơn 1 năm chuyên sâu Flutter và Dart. Có kinh nghiệm xây dựng ứng dụng đa nền tảng iOS/Android với giao diện mượt mà và tích hợp RESTful API.', 1, 'Đà Nẵng', '/api/v1/resumes/files/candidate-8.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 209, '.NET Software Engineer (C# / ASP.NET Core)', '.NET Developer', 'Kỹ sư phần mềm .NET có 2 năm kinh nghiệm lập trình C#, xây dựng các RESTful Web API bằng ASP.NET Core và tương tác với cơ sở dữ liệu SQL Server. Áp dụng nguyên lý Clean Architecture và Entity Framework Core.', 2, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-9.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 210, 'IT Business Analyst (Agile / Banking & FinTech)', 'Business Analyst', 'Chuyên viên phân tích nghiệp vụ phần mềm có 3 năm kinh nghiệm trong các dự án Chuyển đổi số, Ngân hàng và Bán lẻ. Thành thạo khảo sát yêu cầu, vẽ luồng quy trình nghiệp vụ (BPMN) và viết tài liệu User Story chuẩn Agile/Scrum.', 3, 'Hà Nội', '/api/v1/resumes/files/candidate-10.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 211, 'Python Developer (Django / FastAPI)', 'Python Developer', 'Lập trình viên Python có 1 năm kinh nghiệm phát triển các dịch vụ backend với Django REST Framework và FastAPI. Nắm vững kỹ thuật lập trình hướng đối tượng, thao tác cơ sở dữ liệu PostgreSQL và quản lý mã nguồn bằng Git.', 1, 'Hà Nội', '/api/v1/resumes/files/candidate-11.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 212, 'UI/UX Product Designer', 'UI/UX Designer', 'Nhà thiết kế sản phẩm số (UI/UX) với 2 năm kinh nghiệm thiết kế giao diện ứng dụng di động và web trên công cụ Figma. Thành thạo nghiên cứu người dùng, xây dựng User Persona, thiết kế Wireframe, Prototype tương tác cao và xây dựng Design System đồng nhất.', 2, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-12.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 213, 'AI & Machine Learning Engineer', 'AI Engineer', 'Kỹ sư Trí tuệ Nhân tạo với hơn 1 năm nghiên cứu và triển khai các thuật toán Machine Learning và Deep Learning sử dụng Python và PyTorch. Nắm vững toán học nền tảng, tiền xử lý dữ liệu và đánh giá hiệu năng mô hình AI.', 1, 'Hà Nội', '/api/v1/resumes/files/candidate-13.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 214, 'PHP / Laravel Web Developer', 'PHP Developer', 'Lập trình viên PHP có 1 năm kinh nghiệm xây dựng ứng dụng web với Laravel Framework và cơ sở dữ liệu MySQL. Nắm chắc cấu trúc MVC, Eloquent ORM và kỹ năng xây dựng giao diện HTML/CSS/JavaScript cơ bản.', 1, 'Đà Nẵng', '/api/v1/resumes/files/candidate-14.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 215, 'Fresher Java Software Engineer', 'Java Developer', 'Sinh viên mới tốt nghiệp loại Giỏi chuyên ngành CNTT Đại học Bách Khoa Hà Nội. Nắm vững kiến thức nền tảng về Java Core, Lập trình hướng đối tượng OOP, Cấu trúc dữ liệu và Giải thuật. Đã hoàn thành đồ án tốt nghiệp ứng dụng Spring Boot và MySQL.', 0, 'Hà Nội', '/api/v1/resumes/files/candidate-15.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 216, 'Senior Java Backend Engineer / Tech Lead', 'Java Backend Developer', 'Kỹ sư trưởng Backend với hơn 5 năm kinh nghiệm thiết kế kiến trúc hệ thống phân tán chịu tải cao, Microservices bằng Java, Spring Boot, PostgreSQL, Kafka và Kubernetes. Có năng lực dẫn dắt đội ngũ kỹ thuật và tối ưu hóa hệ thống giao dịch quy mô lớn.', 5, 'Hà Nội', '/api/v1/resumes/files/candidate-16.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 217, 'Frontend Developer Intern', 'Frontend Developer', 'Sinh viên năm cuối ngành Công nghệ Thông tin Đại học Công nghệ - ĐHQGHN. Nắm chắc HTML5, CSS3, JavaScript cơ bản và thư viện ReactJS. Tinh thần ham học hỏi, mong muốn tìm kiếm vị trí thực tập để tích lũy kinh nghiệm thực tế.', 0, 'Hà Nội', '/api/v1/resumes/files/candidate-17.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 218, 'Golang Backend Developer (High Concurrency)', 'Backend Developer', 'Kỹ sư Backend với 3 năm kinh nghiệm lập trình Go (Golang), chuyên sâu xử lý concurrency (Goroutines, Channels), xây dựng các microservices hiệu năng cao và độ trễ thấp.', 3, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-18.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 219, 'Automation Test Engineer (Java / Selenium)', 'Software Tester', 'Kỹ sư kiểm thử tự động với 2 năm kinh nghiệm xây dựng kịch bản Automation Testing cho ứng dụng web bằng Java, Selenium WebDriver và tích hợp kiểm thử vào quy trình CI/CD.', 2, 'TP. Hồ Chí Minh', '/api/v1/resumes/files/candidate-19.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 220, 'Data Analyst Intern', 'Data Analyst', 'Sinh viên năm cuối ngành Khoa học Dữ liệu trong Kinh tế Đại học Kinh tế Quốc dân (NEU). Nắm vững kỹ năng truy vấn SQL cơ bản, phân tích số liệu trên Microsoft Excel và trực quan hóa Dashboard với Power BI.', 0, 'Hà Nội', '/api/v1/resumes/files/candidate-20.pdf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (user_id) DO UPDATE SET headline = EXCLUDED.headline, summary = EXCLUDED.summary, updated_at = CURRENT_TIMESTAMP;

-- 7. CANDIDATE SKILLS (Kỹ năng ứng viên)
INSERT INTO candidate_skills (candidate_id, skill_id) VALUES
  (1, 1),
  (1, 11),
  (1, 31),
  (1, 41),
  (1, 59),
  (2, 21),
  (2, 3),
  (2, 4),
  (2, 24),
  (2, 25),
  (2, 26),
  (2, 41),
  (3, 14),
  (3, 15),
  (3, 21),
  (3, 3),
  (3, 4),
  (3, 32),
  (3, 41),
  (4, 2),
  (4, 10),
  (4, 43),
  (4, 45),
  (4, 44),
  (4, 30),
  (4, 36),
  (4, 38),
  (5, 48),
  (5, 10),
  (5, 2),
  (5, 47),
  (5, 69),
  (6, 36),
  (6, 37),
  (6, 38),
  (6, 39),
  (6, 40),
  (6, 41),
  (7, 53),
  (7, 56),
  (7, 10),
  (7, 57),
  (8, 28),
  (8, 9),
  (8, 59),
  (8, 41),
  (9, 5),
  (9, 19),
  (9, 34),
  (9, 59),
  (9, 36),
  (9, 41),
  (10, 67),
  (10, 68),
  (10, 61),
  (10, 10),
  (11, 2),
  (11, 17),
  (11, 18),
  (11, 30),
  (11, 41),
  (12, 66),
  (12, 64),
  (12, 65),
  (13, 2),
  (13, 51),
  (13, 49),
  (13, 50),
  (13, 36),
  (13, 41),
  (14, 8),
  (14, 20),
  (14, 31),
  (14, 24),
  (14, 25),
  (14, 41),
  (15, 1),
  (15, 11),
  (15, 31),
  (15, 62),
  (15, 63),
  (15, 41),
  (16, 1),
  (16, 11),
  (16, 60),
  (16, 30),
  (16, 44),
  (16, 33),
  (16, 36),
  (16, 37),
  (16, 41),
  (17, 21),
  (17, 3),
  (17, 24),
  (17, 25),
  (17, 41),
  (18, 7),
  (18, 60),
  (18, 33),
  (18, 31),
  (18, 36),
  (18, 40),
  (18, 41),
  (19, 54),
  (19, 55),
  (19, 1),
  (19, 56),
  (19, 39),
  (19, 57),
  (19, 10),
  (20, 48),
  (20, 10),
  (20, 69),
  (20, 47)
ON CONFLICT DO NOTHING;

-- 8. JOBS (53 Tin tuyển dụng thực tế)
INSERT INTO jobs (id, title, description, requirements, benefits, level, location, category, job_type, min_salary, max_salary, status, deadline, company_id, created_at, updated_at) VALUES
  (1, 'Java Backend Developer (Spring Boot / Microservices)', 'Tham gia phát triển các phân hệ Backend trong dự án chuyển đổi số doanh nghiệp lớn cho đối tác Nhật Bản và APAC. Xây dựng các RESTful API hiệu năng cao, tối ưu hóa truy vấn CSDL và bảo trì mã nguồn chuẩn clean code.', 'Tốt nghiệp Đại học chuyên ngành CNTT hoặc tương đương. Có từ 1-2 năm kinh nghiệm lập trình Java, thành thạo Spring Boot, Spring Data JPA. Nắm vững hệ quản trị CSDL MySQL hoặc PostgreSQL, có kỹ năng tối ưu truy vấn. Sử dụng thành thạo Git trong quy trình nhóm. Tinh thần chủ động, ham học hỏi.', 'Thu nhập cạnh tranh từ 14 - 24 triệu VNĐ/tháng theo năng lực. Gói bảo hiểm sức khỏe FPT Care dành cho nhân viên và người thân. Cơ hội tham gia đào tạo chứng chỉ quốc tế (AWS, Oracle Java) được công ty tài trợ 100%. Môi trường làm việc năng động tại FPT Tower Cầu Giấy.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 24000000::numeric, 'PUBLISHED', DATE '2026-12-31', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 'Kỹ sư Phát triển Phần mềm Backend Java', 'Nghiên cứu, thiết kế kiến trúc và phát triển các hệ sinh thái phần mềm phục vụ đề án chuyển đổi số quốc gia và khách hàng viễn thông. Đảm bảo hệ thống đạt độ sẵn sàng cao, xử lý hàng triệu giao dịch mỗi ngày.', 'Tối thiểu 3 năm kinh nghiệm phát triển hệ thống Backend bằng Java và Spring Boot. Nắm vững kiến trúc Microservices, message broker Apache Kafka, bộ nhớ đệm Redis. Thành thạo CSDL Oracle Database hoặc PostgreSQL, có kinh nghiệm phân vùng dữ liệu và đánh index. Ưu tiên có kinh nghiệm Docker/K8s.', 'Mức lương thỏa thuận cạnh tranh từ 22 - 38 triệu VNĐ/tháng kèm thưởng dự án và hiệu quả sản xuất kinh doanh (thu nhập năm từ 15-18 tháng lương). Khám sức khỏe định kỳ hàng năm tại bệnh viện quốc tế, hỗ trợ ăn trưa và phụ cấp điện thoại.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 22000000::numeric, 38000000::numeric, 'PUBLISHED', DATE '2027-01-15', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 'Senior Java Backend Engineer (Distributed Systems)', 'Chịu trách nhiệm thiết kế kiến trúc kỹ thuật và trực tiếp hiện thực hóa các dịch vụ backend phục vụ nền tảng số tại VNG Campus. Tối ưu hóa throughput và latency cho các cụm máy chủ quy mô lớn.', 'Từ 5 năm kinh nghiệm làm việc chuyên sâu với Java. Hiểu sâu sắc về Java Concurrency, Garbage Collection, JVM tuning. Kinh nghiệm thực chiến thiết kế hệ thống phân tán, xử lý tải cao với Redis và Kafka. Tốt nghiệp Đại học chuyên ngành Khoa học máy tính hoặc tương đương.', 'Thu nhập hấp dẫn lên đến 60 triệu VNĐ/tháng, thưởng tháng 13 và thưởng hiệu suất hằng năm. Làm việc tại VNG Campus Tân Thuận chuẩn quốc tế: phòng gym, hồ bơi, căng-tin miễn phí bữa trưa và đồ uống.', 'Senior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 35000000::numeric, 60000000::numeric, 'PUBLISHED', DATE '2026-12-25', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 'Chuyên viên Phát triển Phần mềm Java (Fintech Platform)', 'Phát triển các tính năng thanh toán, ví điện tử và dịch vụ tài chính cho siêu ứng dụng MoMo. Xây dựng API tích hợp với hàng trăm ngân hàng và cổng thanh toán quốc tế.', 'Ít nhất 2-3 năm kinh nghiệm lập trình Java, chuyên sâu Spring Boot và Spring Cloud. Hiểu biết về nguyên lý bảo mật hệ thống thanh toán (OAuth2, JWT, mã hóa dữ liệu). Thành thạo MySQL, Redis, Git. Kỹ năng làm việc độc lập và tư duy giải quyết vấn đề tốt.', 'Lương từ 25 - 45 triệu VNĐ tùy năng lực. Thưởng tháng 13 và thưởng dự án hàng quý. Bảo hiểm sức khỏe cao cấp MoMo Care. Trợ cấp ăn trưa, gửi xe và teambuilding định kỳ.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 25000000::numeric, 45000000::numeric, 'PUBLISHED', DATE '2026-12-30', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 'Backend Software Engineer (Java / Spring Boot)', 'Xây dựng các API và dịch vụ backend cho nền tảng bán lẻ và bất động sản công nghệ VinShop và OneHousing. Cộng tác với Tech Lead và Product Owner trong mô hình Agile/Scrum.', 'Từ 1-3 năm kinh nghiệm với Java/Spring Boot. Sử dụng thành thạo PostgreSQL, có kinh nghiệm viết câu truy vấn tối ưu và thiết kế schema CSDL. Hiểu biết về container Docker và kiểm thử đơn vị Unit Testing. Khả năng đọc hiểu tài liệu tiếng Anh tốt.', 'Lương 16 - 28 triệu VNĐ/tháng. Được cấp máy tính MacBook Pro mới khi nhận việc. Gói khám sức khỏe định kỳ Vinmec. Môi trường công nghệ hiện đại, khuyến khích sáng tạo.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 16000000::numeric, 28000000::numeric, 'PUBLISHED', DATE '2026-12-20', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 'Chuyên viên Cao cấp Kỹ thuật Phần mềm Java (Digital Banking)', 'Thiết kế và phát triển các dịch vụ ngân hàng số thế hệ mới tại Techcombank. Tích hợp các luồng giao dịch thanh toán, chuyển khoản liên ngân hàng và quản lý tài khoản khách hàng trên hạ tầng Cloud.', '3-5 năm kinh nghiệm lập trình Java chuyên sâu. Nắm vững Spring Boot, Spring Security, Hibernate. Kinh nghiệm làm việc với hệ thống ngân hàng hoặc tài chính là lợi thế lớn. Thành thạo Oracle DB, kiến trúc Event-Driven với Kafka.', 'Lương từ 25 - 42 triệu VNĐ/tháng. Chế độ đãi ngộ ngân hàng hàng đầu: phụ cấp tài chính, vay ưu đãi lãi suất thấp, bảo hiểm y tế toàn diện. Cơ hội làm việc cùng các chuyên gia quốc tế.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 25000000::numeric, 42000000::numeric, 'PUBLISHED', DATE '2027-01-10', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 'Java Web Developer (Spring Framework / MySQL)', 'Tham gia vào các dự án phần mềm theo đơn đặt hàng của khách hàng Nhật Bản. Viết code backend với Java Spring Boot, phối hợp với đội ngũ Frontend để hoàn thiện các tính năng ứng dụng web.', 'Tốt nghiệp chuyên ngành CNTT. Có từ 1-2 năm kinh nghiệm thực chiến với Java và Spring Boot. Thành thạo thao tác CSDL MySQL (CRUD, index, trigger cơ bản). Có chứng chỉ tiếng Nhật (N3 trở lên) là một lợi thế lớn được hưởng phụ cấp ngôn ngữ.', 'Lương cứng 13 - 22 triệu VNĐ/tháng. Trợ cấp tiếng Nhật hàng tháng từ 2 - 6 triệu VNĐ. Cơ hội đi Onsite làm việc dài hạn hoặc ngắn hạn tại Tokyo, Nhật Bản.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 13000000::numeric, 22000000::numeric, 'PUBLISHED', DATE '2026-12-28', 13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (8, 'Java Software Engineer (Agile Offshore Development)', 'Làm việc trực tiếp trong đội ngũ Scrum theo chuẩn Thụy Sĩ, phát triển các giải pháp phần mềm cho khách hàng châu Âu. Thực hành nghiêm ngặt Test-Driven Development (TDD) và Code Review hàng ngày.', 'Tối thiểu 2 năm kinh nghiệm lập trình Java. Thành thạo Spring Boot, Hibernate, PostgreSQL. Giao tiếp tiếng Anh lưu loát trong công việc hàng ngày với khách hàng nước ngoài. Cam kết thực hành Agile/Scrum.', 'Mức lương 20 - 35 triệu VNĐ/tháng theo năng lực. Lớp đào tạo tiếng Anh và kỹ năng miễn phí hàng tuần. Phục vụ bữa trưa miễn phí tại công ty. Môi trường làm việc chuẩn mực châu Âu không OT.', 'Middle', 'Đà Nẵng', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 20000000::numeric, 35000000::numeric, 'PUBLISHED', DATE '2027-01-20', 15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 'Frontend ReactJS Developer', 'Xây dựng các giao diện Single Page Application (SPA) hiện đại sử dụng ReactJS và TypeScript. Tích hợp các RESTful API và tối ưu hóa hiệu năng render trang web.', 'Tối thiểu 1-2 năm kinh nghiệm lập trình Frontend với ReactJS. Thành thạo HTML5, CSS3, JavaScript (ES6+) và TypeScript. Hiểu biết sâu về React Hooks, State Management (Redux hoặc Zustand). Có kinh nghiệm sử dụng Tailwind CSS hoặc Ant Design.', 'Lương từ 14 - 25 triệu VNĐ/tháng. Gói bảo hiểm sức khỏe cao cấp FPT Care. Đào tạo chuyên môn nội bộ và hỗ trợ thi chứng chỉ frontend quốc tế. Môi trường trẻ trung, cởi mở.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 25000000::numeric, 'PUBLISHED', DATE '2026-12-25', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 'Senior Frontend Engineer (ReactJS / Next.js)', 'Chịu trách nhiệm kiến trúc giao diện các nền tảng thương mại điện tử và cổng thông tin số cho khách hàng Anh và Mỹ. Áp dụng Server-Side Rendering với Next.js để tối ưu SEO và Web Vitals.', 'Tối thiểu 3 năm kinh nghiệm phát triển Frontend, trong đó có ít nhất 2 năm với ReactJS và Next.js. Khả năng viết TypeScript sạch, module hóa cao. Giao tiếp tiếng Anh tự tin trong các cuộc họp trực tuyến với khách hàng.', 'Lương cạnh tranh từ 25 - 45 triệu VNĐ/tháng. Thưởng hiệu suất năm và phụ cấp thiết bị làm việc. Chế độ làm việc Hybrid linh hoạt (2 ngày làm từ xa mỗi tuần).', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 25000000::numeric, 45000000::numeric, 'PUBLISHED', DATE '2027-01-05', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 'Frontend Web Developer (Vue.js / ReactJS)', 'Phát triển giao diện bảng điều khiển Dashboard và ứng dụng người dùng cho các dự án khách hàng Hàn Quốc và Đông Nam Á. Phối hợp với UI/UX Designer để hiện thực hóa bản vẽ Figma thành giao diện web chuẩn xác.', 'Tốt nghiệp Cử nhân CNTT. 1-2 năm kinh nghiệm làm việc với Vue.js (Vue 3) hoặc ReactJS. Nắm vững CSS responsive và kỹ năng cắt giao diện từ bản vẽ Figma pixel-perfect. Tinh thần trách nhiệm cao.', 'Lương 13 - 23 triệu VNĐ/tháng. Thưởng các dịp lễ tết và thưởng dự án. Được tham gia các khóa học nâng cao kỹ thuật và kỹ năng mềm.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 13000000::numeric, 23000000::numeric, 'PUBLISHED', DATE '2026-12-31', 12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 'Web UI Engineer (ReactJS & High Traffic)', 'Phát triển các cổng thanh toán web và giao diện tích hợp mini-app trên nền tảng ZaloPay. Tối ưu hóa kích thước bundle và thời gian phản hồi giao diện cho hàng triệu phiên truy cập đồng thời.', 'Từ 2-4 năm kinh nghiệm làm việc chuyên sâu với ReactJS. Kinh nghiệm thực tế tối ưu hóa hiệu năng web (Core Web Vitals, code-splitting, lazy loading). Thành thạo TypeScript và Git.', 'Thu nhập 24 - 40 triệu VNĐ/tháng. Phụ cấp ăn uống, trang thiết bị làm việc hiện đại. Bảo hiểm sức khỏe quốc tế Aon. Môi trường công nghệ hàng đầu.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 24000000::numeric, 40000000::numeric, 'PUBLISHED', DATE '2026-12-18', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 'Frontend ReactJS Developer (Remote Friendly)', 'Tham gia vào các dự án phần mềm theo tiêu chuẩn phương Tây. Thiết kế các components có khả năng tái sử dụng cao, áp dụng các tiêu chuẩn Clean Code và viết Unit Test cho logic giao diện.', '1.5 - 3 năm kinh nghiệm với ReactJS. Nắm vững CSS Flexbox, Grid, Responsive Design. Tiếng Anh đọc viết tốt để giao tiếp với khách hàng nước ngoài qua Jira và Slack.', 'Mức lương 15 - 26 triệu VNĐ/tháng. Đánh giá tăng lương 2 lần/năm. Hỗ trợ làm việc từ xa kết hợp văn phòng Đà Nẵng. Hoạt động ngoại khóa và du lịch thường niên.', 'Junior', 'Đà Nẵng', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 26000000::numeric, 'PUBLISHED', DATE '2027-01-15', 14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 'Fullstack Developer (Java & ReactJS)', 'Phát triển toàn diện từ Backend đến Frontend cho hệ thống nội bộ và ứng dụng ngân hàng số phục vụ doanh nghiệp. Tối ưu hóa trải nghiệm người dùng và đảm bảo an toàn giao dịch.', 'Ít nhất 2-3 năm kinh nghiệm lập trình cả Java Spring Boot và ReactJS. Có khả năng thiết kế cơ sở dữ liệu quan hệ (Oracle hoặc PostgreSQL). Nắm vững RESTful API và quy chuẩn bảo mật OWASP.', 'Thu nhập 22 - 38 triệu VNĐ/tháng. Thưởng hiệu quả kinh doanh cuối năm từ 2-4 tháng lương. Chế độ vay ưu đãi dành cho cán bộ nhân viên ngân hàng.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 22000000::numeric, 38000000::numeric, 'PUBLISHED', DATE '2026-12-31', 7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 'Fullstack JavaScript Developer (Node.js & ReactJS)', 'Xây dựng các sản phẩm SaaS đa người dùng phục vụ thị trường Úc và Singapore. Sử dụng kiến trúc Fullstack JavaScript với Node.js/Express ở Backend và ReactJS ở Frontend.', 'Tối thiểu 1-2 năm kinh nghiệm lập trình Fullstack với Node.js và ReactJS. Thành thạo TypeScript, thao tác CSDL MongoDB hoặc PostgreSQL. Tác phong làm việc chuyên nghiệp, đúng tiến độ.', 'Lương 14 - 24 triệu VNĐ/tháng. Hỗ trợ chi phí nhà ở khi chuyển vùng đến Đà Nẵng làm việc. Cơ hội onsite công tác nước ngoài. Khám sức khỏe định kỳ.', 'Junior', 'Đà Nẵng', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 24000000::numeric, 'PUBLISHED', DATE '2027-01-20', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 'Fullstack Web Engineer (TypeScript, Node.js & React)', 'Phát triển các giải pháp phần mềm tùy biến cho các đối tác công nghệ Bắc Mỹ. Thiết kế kiến trúc module hóa với NestJS ở phía máy chủ và ReactJS ở phía trình duyệt.', 'Từ 2-4 năm kinh nghiệm lập trình web Fullstack. Nắm vững TypeScript từ Backend đến Frontend. Thành thạo Docker để container hóa ứng dụng. Tiếng Anh giao tiếp tốt.', 'Lương 24 - 40 triệu VNĐ/tháng. Chế độ bảo hiểm Bảo Việt toàn diện. Trợ cấp học tập và nâng cao trình độ. Môi trường đa văn hóa thân thiện.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 24000000::numeric, 40000000::numeric, 'PUBLISHED', DATE '2026-12-25', 14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 'Software Engineer Fullstack (Python / ReactJS)', 'Phát triển các cổng thông tin và ứng dụng web quản lý dữ liệu sử dụng backend Django REST Framework và frontend ReactJS. Kiểm thử và triển khai ứng dụng cho các đối tác quốc tế.', 'Tốt nghiệp Đại học khối kỹ thuật. Có từ 1-2 năm kinh nghiệm với Python/Django và ReactJS. Hiểu biết về CSDL PostgreSQL. Khả năng đọc tài liệu kỹ thuật tiếng Anh.', 'Lương 13 - 22 triệu VNĐ/tháng. Đào tạo miễn phí tại Trung tâm Đào tạo TMA. Thưởng dự án và các hoạt động thể thao, câu lạc bộ công ty sôi động.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 13000000::numeric, 22000000::numeric, 'PUBLISHED', DATE '2026-12-30', 11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 'Node.js Backend Developer (NestJS / TypeScript)', 'Xây dựng các dịch vụ backend mở rộng bằng NestJS và TypeScript. Triển khai API cho các ứng dụng di động và web khách hàng, đảm bảo tính bảo mật và tối ưu tốc độ xử lý.', '1.5 - 3 năm kinh nghiệm lập trình Backend với Node.js/NestJS. Thành thạo TypeScript và ORM (TypeORM hoặc Prisma). Hiểu biết về Docker và CSDL PostgreSQL.', 'Lương 15 - 26 triệu VNĐ/tháng. Bảo hiểm sức khỏe quốc tế. Môi trường công nghệ hiện đại, cơ hội nâng cao trình độ tiếng Anh.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 26000000::numeric, 'PUBLISHED', DATE '2027-01-10', 14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 'Backend Engineer (Node.js & Distributed Cache)', 'Phát triển hệ thống backend thời gian thực cho nền tảng trò chơi trực tuyến VNGGames. Tối ưu hóa xử lý đồng thời, quản lý phiên người dùng với Redis Cache và hệ thống phân tán.', 'Tối thiểu 3 năm kinh nghiệm phát triển backend với Node.js. Nắm vững Event Loop, asynchronous programming, tối ưu bộ nhớ. Kinh nghiệm với MySQL, Redis và Docker.', 'Thu nhập 25 - 45 triệu VNĐ/tháng kèm thưởng thành tích dự án. Môi trường làm việc năng động, đầy đủ tiện ích thể thao giải trí tại VNG Campus.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 25000000::numeric, 45000000::numeric, 'PUBLISHED', DATE '2026-12-22', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 'Software Engineer - Node.js Services', 'Tham gia phát triển các dịch vụ mini-app và tiện ích sinh thái trên ứng dụng MoMo. Xây dựng các API nhẹ, tối ưu hóa tốc độ phản hồi và kết nối với cơ sở dữ liệu NoSQL.', 'Có từ 1-2 năm kinh nghiệm làm việc với Node.js/Express. Hiểu biết về cơ sở dữ liệu MongoDB và Redis. Tinh thần học hỏi công nghệ mới và kỹ năng phối hợp nhóm tốt.', 'Lương 16 - 28 triệu VNĐ/tháng. Gói bảo hiểm sức khỏe MoMo Care. Ăn trưa miễn phí tại công ty. Môi trường Fintech năng động, quy mô lớn.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 16000000::numeric, 28000000::numeric, 'PUBLISHED', DATE '2027-01-05', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (21, 'Python Backend Developer (Django / FastAPI)', 'Phát triển các dịch vụ API phía máy chủ sử dụng Django và FastAPI cho các khách hàng viễn thông và y tế tại Bắc Mỹ. Tích hợp các module phân tích dữ liệu tự động.', '1-3 năm kinh nghiệm lập trình Python. Nắm vững ít nhất một framework: Django hoặc FastAPI. Sử dụng thành thạo PostgreSQL, có kỹ năng viết truy vấn và ORM hiệu quả.', 'Lương 14 - 24 triệu VNĐ/tháng. Đào tạo nâng cao chuyên môn. Cơ hội thăng tiến lên vị trí Senior hoặc Tech Lead.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 24000000::numeric, 'PUBLISHED', DATE '2026-12-28', 11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (22, 'Backend Engineer - Python & Data Integration', 'Xây dựng các backend service tích hợp mô hình AI và phát hiện gian lận (Fraud Detection) vào luồng giao dịch thanh toán MoMo. Đảm bảo tốc độ phản hồi tính bằng mili-giây.', 'Từ 2-4 năm kinh nghiệm làm việc với Python. Thành thạo FastAPI, xử lý luồng dữ liệu thời gian thực với Kafka và Redis. Khả năng chịu áp lực cao trong môi trường Fintech.', 'Lương 24 - 42 triệu VNĐ/tháng. Thưởng hiệu quả kinh doanh, gói khám sức khỏe MoMo Care cao cấp.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 24000000::numeric, 42000000::numeric, 'PUBLISHED', DATE '2027-01-15', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (23, 'Python Software Engineer (AI Infrastructure)', 'Phát triển các dịch vụ microservices bao bọc và triển khai các mô hình AI thị giác máy tính và xe thông minh lên hạ tầng Cloud và Edge thiết bị.', 'Tốt nghiệp Đại học chuyên ngành CNTT loại Khá/Giỏi. Có 1-2 năm kinh nghiệm lập trình Python thành thạo. Nắm vững môi trường Linux, container hóa Docker và thiết kế REST API.', 'Lương 18 - 32 triệu VNĐ/tháng. Làm việc trực tiếp với các nhà khoa học AI hàng đầu thế giới. Gói bảo hiểm sức khỏe Vingroup, sử dụng tiện ích trong hệ sinh thái Vingroup.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 18000000::numeric, 32000000::numeric, 'PUBLISHED', DATE '2026-12-20', 16, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (24, 'PHP / Laravel Developer', 'Tham gia phát triển các hệ thống thương mại điện tử và trang quản trị doanh nghiệp sử dụng PHP và Laravel framework cho đối tác Nhật Bản.', '1-2 năm kinh nghiệm làm việc với PHP và Laravel. Thành thạo CSDL MySQL, HTML5, CSS3, JavaScript cơ bản. Có khả năng đọc hiểu tài liệu kỹ thuật và tuân thủ quy trình bảo mật.', 'Lương 12 - 20 triệu VNĐ/tháng. Trợ cấp tiếng Nhật nếu có chứng chỉ. Thưởng tháng 13 và thưởng dự án. Môi trường làm việc trẻ trung.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 12000000::numeric, 20000000::numeric, 'PUBLISHED', DATE '2026-12-27', 13, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (25, 'Web Developer (PHP & MySQL)', 'Bảo trì, nâng cấp và phát triển các tính năng mới cho các hệ thống web doanh nghiệp sử dụng PHP và CSDL MySQL.', 'Tốt nghiệp Cao đẳng/Đại học CNTT. Có từ 1 năm kinh nghiệm lập trình PHP. Nắm vững cú pháp truy vấn MySQL, thao tác Git cơ bản.', 'Lương 11 - 18 triệu VNĐ/tháng. Đào tạo kỹ năng làm việc chuyên nghiệp, cơ hội học hỏi các công nghệ mới trong tập đoàn.', 'Junior', 'Đà Nẵng', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 11000000::numeric, 18000000::numeric, 'PUBLISHED', DATE '2027-01-10', 11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (26, 'Senior .NET Core Software Engineer', 'Thiết kế và phát triển các ứng dụng cấp doanh nghiệp trên nền tảng .NET Core và Microsoft Azure cho các khách hàng tài chính và bảo hiểm tại châu Âu.', '3-5 năm kinh nghiệm lập trình C# và .NET Core (ASP.NET Core Web API). Thành thạo SQL Server, Entity Framework Core. Tiếng Anh lưu loát trong giao tiếp công việc.', 'Lương 24 - 42 triệu VNĐ/tháng. Chế độ làm việc linh hoạt, bảo hiểm sức khỏe quốc tế cao cấp, phụ cấp chứng chỉ Microsoft.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 24000000::numeric, 42000000::numeric, 'PUBLISHED', DATE '2026-12-31', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (27, 'Kỹ sư Phần mềm .NET (Enterprise Solutions)', 'Xây dựng các phần mềm quản trị điều hành, văn phòng điện tử và quản lý y tế giáo dục cho khối cơ quan hành chính nhà nước.', '1-2 năm kinh nghiệm lập trình C# / .NET. Sử dụng thành thạo SQL Server. Tốt nghiệp Đại học chính quy ngành CNTT, Điện tử viễn thông.', 'Lương 15 - 25 triệu VNĐ/tháng. Thu nhập cả năm từ 15-17 tháng lương. Khám sức khỏe định kỳ và hỗ trợ ăn trưa tại Viettel.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 25000000::numeric, 'PUBLISHED', DATE '2027-01-20', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (28, '.NET Developer (C# / ASP.NET Web API)', 'Phát triển các module chức năng backend sử dụng C# .NET Core theo kiến trúc Clean Architecture cho các đối tác công nghệ tại Úc.', 'Từ 1-3 năm kinh nghiệm với C# và .NET Core. Nắm vững Entity Framework và truy vấn SQL Server. Khả năng đọc viết tiếng Anh tốt.', 'Lương 14 - 24 triệu VNĐ/tháng. Review lương 2 lần/năm. Đào tạo bài bản và môi trường làm việc cởi mở tại Đà Nẵng.', 'Junior', 'Đà Nẵng', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 24000000::numeric, 'PUBLISHED', DATE '2026-12-25', 14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (29, 'Mobile Developer (Flutter / Dart)', 'Xây dựng các màn hình và tính năng giao diện người dùng mượt mà trên ứng dụng MoMo bằng công nghệ Flutter, tích hợp với backend qua RESTful API.', '1-3 năm kinh nghiệm phát triển ứng dụng di động với Flutter và Dart. Nắm vững các mô hình quản lý trạng thái (Bloc, Provider). Có ứng dụng đã xuất bản trên Google Play hoặc App Store là lợi thế.', 'Lương 16 - 30 triệu VNĐ/tháng. Gói chăm sóc sức khỏe MoMo Care. Trợ cấp ăn trưa, teambuilding định kỳ hàng quý.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 16000000::numeric, 30000000::numeric, 'PUBLISHED', DATE '2026-12-30', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (30, 'Mobile App Engineer (Flutter & React Native)', 'Phát triển các ứng dụng di động đa nền tảng cho khách hàng quốc tế trong các lĩnh vực tài chính, thương mại và logistics.', 'Có từ 1-2 năm kinh nghiệm với Flutter hoặc React Native. Hiểu biết về vòng đời ứng dụng di động và tối ưu hóa hiệu năng render giao diện.', 'Lương 14 - 24 triệu VNĐ/tháng. Đào tạo công nghệ miễn phí, môi trường làm việc quốc tế chuyên nghiệp.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 14000000::numeric, 24000000::numeric, 'PUBLISHED', DATE '2027-01-15', 11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (31, 'Kỹ sư Lập trình Ứng dụng Di động', 'Xây dựng các ứng dụng di động phục vụ chuyển đổi số cho khối doanh nghiệp và chính phủ, đảm bảo tiêu chuẩn an toàn bảo mật nghiêm ngặt.', '2-4 năm kinh nghiệm phát triển ứng dụng di động. Nắm vững kiến trúc phần mềm Clean Architecture, MVVM. Tư duy giải thuật và cấu trúc dữ liệu tốt.', 'Lương 20 - 35 triệu VNĐ/tháng. Thu nhập cả năm lên đến 16 tháng lương. Bảo hiểm y tế quốc tế và các chế độ đãi ngộ Tập đoàn Viettel.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 20000000::numeric, 35000000::numeric, 'PUBLISHED', DATE '2026-12-25', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (32, 'Software Test Engineer (Manual & Automation QA)', 'Xây dựng tài liệu Test Plan, thiết kế Test Case và thực hiện kiểm thử chức năng cho các sản phẩm phần mềm SaaS của KMS. Từng bước tự động hóa các kịch bản kiểm thử hồi quy bằng Selenium.', '1-2 năm kinh nghiệm kiểm thử phần mềm. Nắm vững quy trình kiểm thử, kỹ thuật thiết kế test case (phân vùng tương đương, bảng quyết định). Thành thạo Postman để test API và viết câu lệnh truy vấn SQL.', 'Lương 13 - 23 triệu VNĐ/tháng. Được đào tạo bài bản từ Manual lên Automation. Chế độ bảo hiểm chăm sóc sức khỏe toàn diện và môi trường văn hóa Mỹ cởi mở.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 13000000::numeric, 23000000::numeric, 'PUBLISHED', DATE '2026-12-30', 9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (33, 'QA Automation Engineer (Java / Selenium)', 'Xây dựng khung kiểm thử tự động hóa (Automation Framework) cho các luồng nghiệp vụ ngân hàng số Techcombank. Tích hợp kiểm thử tự động vào đường ống CI/CD.', '2-4 năm kinh nghiệm Automation QA. Thành thạo lập trình Java và thư viện Selenium WebDriver hoặc RestAssured. Nắm vững quy trình tích hợp liên tục CI/CD với Jenkins hoặc GitLab CI.', 'Lương 20 - 35 triệu VNĐ/tháng. Thưởng hiệu quả kinh doanh, gói khám sức khỏe Techcombank Care. Cơ hội tiếp cận các dự án chuyển đổi số ngân hàng tầm cỡ.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 20000000::numeric, 35000000::numeric, 'PUBLISHED', DATE '2027-01-10', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (34, 'Quality Assurance Engineer (E-commerce Platform)', 'Đảm bảo chất lượng các tính năng mua sắm, thanh toán và xử lý đơn hàng trên sàn thương mại điện tử Shopee. Thiết kế kịch bản kiểm thử API và dữ liệu giao dịch.', 'Tốt nghiệp Đại học CNTT. 1-2 năm kinh nghiệm QA/QC. Khả năng viết kịch bản kiểm thử chi tiết, tư duy logic nhạy bén phát hiện lỗi tiềm ẩn. Kỹ năng truy vấn SQL tốt.', 'Thu nhập 15 - 26 triệu VNĐ/tháng. Bữa sáng và đồ ăn nhẹ miễn phí tại văn phòng Shopee Saigon Centre. Môi trường thương mại điện tử quy mô quốc tế.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 26000000::numeric, 'PUBLISHED', DATE '2026-12-25', 18, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (35, 'QC Software Tester (Game & Web Platform)', 'Thực hiện kiểm thử chức năng, giao diện và hiệu năng cơ bản cho các sản phẩm game và dịch vụ số tại VNG Campus. Báo cáo và theo dõi tiến độ khắc phục lỗi trên Jira.', 'Sinh viên mới tốt nghiệp hoặc có dưới 1 năm kinh nghiệm kiểm thử phần mềm. Nắm chắc kiến thức nền tảng về ISTQB. Chăm chỉ, cẩn thận và có niềm đam mê với công nghệ.', 'Lương 10 - 16 triệu VNĐ/tháng. Được các Senior QA trực tiếp hướng dẫn và đào tạo. Hưởng trọn vẹn chế độ đãi ngộ và tiện ích thể thao tại VNG Campus.', 'Fresher', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 10000000::numeric, 16000000::numeric, 'PUBLISHED', DATE '2026-12-18', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (36, 'Software QA Engineer (Manual & API Testing)', 'Kiểm thử các dự án phần mềm xuất khẩu sang thị trường Bắc Mỹ và châu Âu. Phối hợp chặt chẽ với các lập trình viên để xác định nguyên nhân gốc rễ của lỗi.', 'Từ 1 năm kinh nghiệm kiểm thử phần mềm. Sử dụng thành thạo Postman để kiểm thử API. Kỹ năng tiếng Anh đọc viết tài liệu kỹ thuật tốt.', 'Lương 12 - 20 triệu VNĐ/tháng. Đào tạo chứng chỉ kiểm thử quốc tế ISTQB. Môi trường làm việc ổn định, thân thiện.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 12000000::numeric, 20000000::numeric, 'PUBLISHED', DATE '2027-01-15', 11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (37, 'Data Analyst (E-commerce & User Behavior)', 'Phân tích hành vi mua sắm của khách hàng và hiệu quả chiến dịch khuyến mãi trên sàn thương mại điện tử Tiki. Xây dựng các Dashboard điều hành tự động hóa trên Power BI.', '1-2 năm kinh nghiệm làm việc ở vị trí Data Analyst. Thành thạo viết truy vấn SQL phức tạp (Window Functions, CTE). Có kỹ năng xử lý dữ liệu với Python (Pandas) và trực quan hóa dữ liệu.', 'Lương 15 - 26 triệu VNĐ/tháng. Môi trường dữ liệu lớn thực tế hàng chục terabyte. Voucher mua sắm TikiNOW và gói bảo hiểm sức khỏe cao cấp.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 26000000::numeric, 'PUBLISHED', DATE '2026-12-25', 17, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (38, 'Chuyên viên Phân tích Dữ liệu (Data Analyst)', 'Khai thác cơ sở dữ liệu khách hàng ngân hàng số, phân khúc đối tượng và xây dựng các báo cáo phân tích hiệu quả sản phẩm tài chính phục vụ Ban điều hành MBBank.', 'Tốt nghiệp Đại học khối ngành CNTT, Toán tin hoặc Kinh tế. 1-2 năm kinh nghiệm phân tích dữ liệu. Thành thạo SQL và Microsoft Power BI.', 'Lương 16 - 28 triệu VNĐ/tháng. Chế độ đãi ngộ ngân hàng MBBank, phụ cấp tài chính và thưởng hiệu quả cuối năm hấp dẫn.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 16000000::numeric, 28000000::numeric, 'PUBLISHED', DATE '2027-01-10', 8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (39, 'Product Data Analyst (Game & Digital Content)', 'Đo lường các chỉ số tăng trưởng sản phẩm (Retention, Churn Rate, LTV, ARPU). Cung cấp góc nhìn phân tích chuyên sâu định hướng phát triển sản phẩm trò chơi VNG.', '2-4 năm kinh nghiệm làm Product Data Analyst. Kỹ năng SQL thành thạo xử lý hàng triệu dòng dữ liệu. Kỹ năng trình bày (Storytelling with Data) và giải quyết vấn đề xuất sắc.', 'Lương 22 - 38 triệu VNĐ/tháng. Thưởng thành tích sản phẩm, môi trường VNG Campus chuẩn quốc tế.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 22000000::numeric, 38000000::numeric, 'PUBLISHED', DATE '2026-12-20', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (40, 'Senior Data Engineer (Lakehouse & Spark)', 'Thiết kế kiến trúc kho dữ liệu Data Lakehouse, phát triển các đường ống ETL/ELT xử lý hàng terabyte dữ liệu giao dịch mỗi ngày từ hệ sinh thái VinShop và VinID.', '3-5 năm kinh nghiệm làm Data Engineer. Chuyên sâu về Apache Spark (PySpark), Apache Airflow và lập mô hình dữ liệu (Dimensional Modeling). Kinh nghiệm làm việc trên nền tảng AWS.', 'Thu nhập hấp dẫn 28 - 50 triệu VNĐ/tháng. Cấp MacBook Pro M-series. Chế độ bảo hiểm sức khỏe Vinmec toàn diện.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 28000000::numeric, 50000000::numeric, 'PUBLISHED', DATE '2026-12-28', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (41, 'Big Data Engineer (Hadoop / Spark / Kafka)', 'Xây dựng hạ tầng dữ liệu lớn thời gian thực hỗ trợ các bài toán chấm điểm tín dụng và tiếp thị cá nhân hóa cho khách hàng ngân hàng số Techcombank.', 'Tối thiểu 3 năm kinh nghiệm trong lĩnh vực Big Data. Thành thạo lập trình Python/Java, xử lý luồng dữ liệu thời gian thực với Apache Kafka và Spark Streaming.', 'Lương 26 - 48 triệu VNĐ/tháng. Thưởng cuối năm theo kết quả kinh doanh. Cơ hội làm việc với các chuyên gia dữ liệu hàng đầu thế giới.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 26000000::numeric, 48000000::numeric, 'PUBLISHED', DATE '2027-01-10', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (42, 'Data Engineer (Data Pipeline & BigQuery)', 'Vận hành và tối ưu hóa các đường ống dữ liệu nội bộ phục vụ báo cáo vận hành và cung cấp dữ liệu sạch cho đội ngũ Machine Learning của MoMo.', '1.5 - 3 năm kinh nghiệm làm việc với dữ liệu. Thành thạo SQL và Python. Có kinh nghiệm điều phối luồng công việc với Apache Airflow.', 'Lương 18 - 32 triệu VNĐ/tháng. Bảo hiểm MoMo Care, trợ cấp ăn trưa và môi trường làm việc kỳ lân Fintech năng động.', 'Junior', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 18000000::numeric, 32000000::numeric, 'PUBLISHED', DATE '2026-12-25', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (43, 'Data Platform Engineer (Game Data Backbone)', 'Xây dựng và duy trì hạ tầng dữ liệu GDS (Game Data Backbone) thu nhận và xử lý hàng tỷ bản ghi nhật ký sự kiện game mỗi ngày.', '2-4 năm kinh nghiệm phát triển hạ tầng dữ liệu. Nắm vững hệ sinh thái Big Data: Kafka, Spark, Hive. Kỹ năng tối ưu hóa hiệu năng cụm phân tán.', 'Thu nhập 26 - 45 triệu VNĐ/tháng. Làm việc tại VNG Campus với đầy đủ tiện ích thể thao, ăn uống cao cấp.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 26000000::numeric, 45000000::numeric, 'PUBLISHED', DATE '2026-12-15', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (44, 'AI Research Engineer (Computer Vision & Deep Learning)', 'Nghiên cứu và phát triển các thuật toán thị giác máy tính và học sâu tiên tiến phục vụ các tính năng hỗ trợ lái xe tự động (ADAS) và camera thông minh.', 'Tốt nghiệp Thạc sĩ hoặc Cử nhân xuất sắc ngành Khoa học máy tính, Toán tin hoặc AI. Có từ 2 năm kinh nghiệm nghiên cứu AI chuyên sâu. Thành thạo PyTorch và Python. Có bài báo khoa học tại các hội nghị hàng đầu (CVPR, ICCV, NeurIPS) là lợi thế vượt trội.', 'Thu nhập thỏa thuận từ 28 - 55 triệu VNĐ/tháng theo năng lực. Môi trường nghiên cứu AI đẳng cấp thế giới, hệ thống siêu máy tính NVIDIA DGX phục vụ huấn luyện mô hình.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 28000000::numeric, 55000000::numeric, 'PUBLISHED', DATE '2026-12-31', 16, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (45, 'Senior Machine Learning Engineer (LLM & GenAI)', 'Thiết kế, tích hợp và triển khai các ứng dụng thông minh ứng dụng mô hình ngôn ngữ lớn (LLM), kỹ thuật RAG và tác nhân tự hành (AI Agents) cho khách hàng quốc tế.', '3+ năm kinh nghiệm phát triển hệ thống phần mềm và Machine Learning. Nắm vững kỹ thuật tinh chỉnh (fine-tuning) và triển khai mô hình học máy vào thực tế. Tiếng Anh lưu loát.', 'Mức lương 26 - 48 triệu VNĐ/tháng. Đào tạo liên tục về GenAI. Bảo hiểm sức khỏe quốc tế và chế độ làm việc kết hợp linh hoạt.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 26000000::numeric, 48000000::numeric, 'PUBLISHED', DATE '2027-01-20', 9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (46, 'Kỹ sư Trí tuệ Nhân tạo (NLP / Speech Processing)', 'Nghiên cứu và phát triển các mô hình nhận dạng tiếng nói (ASR), tổng hợp giọng nói (TTS) và trợ lý ảo tiếng Việt cho trung tâm điều hành thông minh IOC.', '1-3 năm kinh nghiệm trong lĩnh vực AI/NLP. Thành thạo ngôn ngữ Python và thư viện PyTorch hoặc TensorFlow. Nắm vững kiến thức toán học, xác suất thống kê và thuật toán.', 'Lương 18 - 32 triệu VNĐ/tháng. Thu nhập năm 15-18 tháng lương. Khám sức khỏe định kỳ bệnh viện quốc tế.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 18000000::numeric, 32000000::numeric, 'PUBLISHED', DATE '2027-01-15', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (47, 'AI Research Scientist - Natural Language Processing', 'Phát triển các thuật toán xử lý ngôn ngữ tự nhiên tiếng Việt cho nền tảng trợ lý ảo Kiki và các tính năng thông minh trên ứng dụng Zalo với hàng chục triệu người dùng.', 'Từ 2 năm kinh nghiệm nghiên cứu chuyên sâu NLP. Thành thạo PyTorch, Transformers architecture. Kỹ năng lập trình Python xuất sắc.', 'Lương 28 - 52 triệu VNĐ/tháng. Làm việc tại phòng thí nghiệm Zalo AI Lab hàng đầu Việt Nam. Môi trường công nghệ hiện đại.', 'Middle', 'TP. Hồ Chí Minh', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 28000000::numeric, 52000000::numeric, 'PUBLISHED', DATE '2026-12-25', 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (48, 'IT Business Analyst (Retail & FinTech Platform)', 'Thu thập, phân tích và mô hình hóa các yêu cầu nghiệp vụ cho nền tảng phân phối bán lẻ VinShop. Viết tài liệu đặc tả chức năng (SRS, User Stories) và phối hợp cùng đội ngũ kỹ thuật trong từng Sprint.', 'Tối thiểu 2-3 năm kinh nghiệm làm IT Business Analyst. Thành thạo quy trình phát triển phần mềm Agile/Scrum. Kỹ năng giao tiếp và đàm phán với các bên liên quan xuất sắc. Biết truy vấn SQL cơ bản là một lợi thế.', 'Lương 20 - 35 triệu VNĐ/tháng. Cấp MacBook làm việc. Chế độ bảo hiểm sức khỏe Vinmec. Môi trường làm việc năng động và lộ trình thăng tiến rõ ràng.', 'Middle', 'Hà Nội', 'BUSINESS', 'FULL_TIME', 20000000::numeric, 35000000::numeric, 'PUBLISHED', DATE '2026-12-28', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (49, 'Technical Business Analyst (Agile Software)', 'Làm việc trực tiếp cùng khách hàng Thụy Sĩ và châu Âu để làm rõ các yêu cầu tính năng phần mềm. Quản lý Product Backlog và hỗ trợ Scrum Team trong việc hiện thực hóa giải pháp.', '1.5 - 3 năm kinh nghiệm BA. Tiếng Anh lưu loát cả 4 kỹ năng. Hiểu sâu sắc về triết lý và thực hành Agile/Scrum.', 'Lương 16 - 28 triệu VNĐ/tháng. Phục vụ bữa trưa miễn phí tại công ty. Không OT. Chế độ đào tạo chuẩn châu Âu.', 'Junior', 'TP. Hồ Chí Minh', 'BUSINESS', 'FULL_TIME', 16000000::numeric, 28000000::numeric, 'PUBLISHED', DATE '2027-01-10', 15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (50, 'Chuyên viên Phân tích Nghiệp vụ Phần mềm (Digital Banking BA)', 'Tham gia vào các dự án chuyển đổi số ngân hàng bán lẻ tại Techcombank. Phân tích các luồng nghiệp vụ cho vay, mở tài khoản trực tuyến eKYC và thanh toán.', '2-4 năm kinh nghiệm làm BA, ưu tiên trong lĩnh vực ngân hàng, tài chính hoặc bảo hiểm. Nắm vững kỹ thuật lập sơ đồ luồng quy trình (BPMN).', 'Lương 22 - 38 triệu VNĐ/tháng. Thưởng hiệu suất năm. Gói bảo hiểm sức khỏe Techcombank Care và nhiều chế độ đãi ngộ hàng đầu.', 'Middle', 'Hà Nội', 'BUSINESS', 'FULL_TIME', 22000000::numeric, 38000000::numeric, 'PUBLISHED', DATE '2026-12-31', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (51, 'DevOps Engineer (Kubernetes & AWS)', 'Thiết kế, xây dựng và tự động hóa hạ tầng triển khai phần mềm cho khách hàng toàn cầu trên nền tảng AWS. Vận hành cụm Kubernetes (EKS) và tối ưu hóa chi phí điện toán đám mây.', '2-4 năm kinh nghiệm làm DevOps/Cloud. Thành thạo Docker, Kubernetes, các công cụ CI/CD (GitLab CI hoặc Jenkins). Nắm vững hệ điều hành Linux và mạng máy tính.', 'Thu nhập 22 - 40 triệu VNĐ/tháng. Tài trợ 100% chi phí thi các chứng chỉ quốc tế (AWS Certified Solutions Architect, CKA). Gói bảo hiểm FPT Care.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 22000000::numeric, 40000000::numeric, 'PUBLISHED', DATE '2026-12-25', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (52, 'Chuyên viên Quản trị Hệ thống DevOps (Banking Cloud)', 'Quản trị và vận hành hạ tầng Microservices ngân hàng trên nền tảng Private Cloud và Hybrid Cloud. Đảm bảo tính liên tục của dịch vụ, giám sát tài nguyên và phản ứng sự cố 24/7.', 'Tối thiểu 3 năm kinh nghiệm quản trị hệ thống Linux và hạ tầng container. Nắm vững tiêu chuẩn an toàn thông tin ngành ngân hàng.', 'Lương 24 - 42 triệu VNĐ/tháng. Thưởng cuối năm 2-4 tháng lương. Gói bảo hiểm cao cấp và chế độ ưu đãi nhân viên VPBank.', 'Middle', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 24000000::numeric, 42000000::numeric, 'PUBLISHED', DATE '2027-01-15', 7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (53, 'Kỹ sư Quản trị Hạ tầng Điện toán Đám mây', 'Vận hành và giám sát hạ tầng máy chủ ảo hóa cho các hệ thống phần mềm dùng chung của các bộ ngành và chính quyền địa phương.', '1-2 năm kinh nghiệm quản trị hệ thống Linux. Hiểu biết về container hóa Docker và quy trình triển khai tự động CI/CD.', 'Lương 15 - 26 triệu VNĐ/tháng. Chế độ đãi ngộ ổn định, bảo hiểm đầy đủ theo quy định của Tập đoàn VNPT.', 'Junior', 'Hà Nội', 'INFORMATION_TECHNOLOGY', 'FULL_TIME', 15000000::numeric, 26000000::numeric, 'PUBLISHED', DATE '2026-12-30', 19, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, updated_at = CURRENT_TIMESTAMP;

-- 9. JOB SKILLS (Kỹ năng yêu cầu của tin tuyển dụng)
INSERT INTO job_skills (job_id, skill_id) VALUES
  (1, 1),
  (1, 11),
  (1, 31),
  (1, 41),
  (1, 59),
  (2, 1),
  (2, 11),
  (2, 35),
  (2, 44),
  (2, 33),
  (2, 60),
  (2, 36),
  (3, 1),
  (3, 11),
  (3, 60),
  (3, 31),
  (3, 33),
  (3, 44),
  (3, 36),
  (3, 40),
  (4, 1),
  (4, 11),
  (4, 59),
  (4, 31),
  (4, 33),
  (4, 36),
  (4, 41),
  (5, 1),
  (5, 11),
  (5, 30),
  (5, 36),
  (5, 41),
  (5, 59),
  (6, 1),
  (6, 11),
  (6, 35),
  (6, 60),
  (6, 44),
  (6, 41),
  (7, 1),
  (7, 11),
  (7, 31),
  (7, 41),
  (7, 24),
  (7, 25),
  (8, 1),
  (8, 11),
  (8, 30),
  (8, 59),
  (8, 58),
  (8, 61),
  (8, 70),
  (9, 21),
  (9, 3),
  (9, 4),
  (9, 24),
  (9, 25),
  (9, 26),
  (9, 41),
  (10, 21),
  (10, 22),
  (10, 4),
  (10, 27),
  (10, 24),
  (10, 25),
  (10, 70),
  (11, 23),
  (11, 21),
  (11, 3),
  (11, 24),
  (11, 25),
  (11, 41),
  (12, 21),
  (12, 3),
  (12, 4),
  (12, 27),
  (12, 26),
  (12, 41),
  (13, 21),
  (13, 3),
  (13, 4),
  (13, 24),
  (13, 25),
  (13, 59),
  (13, 41),
  (14, 1),
  (14, 11),
  (14, 21),
  (14, 35),
  (14, 59),
  (14, 41),
  (15, 14),
  (15, 21),
  (15, 3),
  (15, 4),
  (15, 32),
  (15, 15),
  (15, 41),
  (16, 4),
  (16, 14),
  (16, 21),
  (16, 30),
  (16, 36),
  (16, 59),
  (16, 41),
  (17, 2),
  (17, 17),
  (17, 21),
  (17, 30),
  (17, 24),
  (17, 25),
  (17, 41),
  (18, 14),
  (18, 16),
  (18, 4),
  (18, 30),
  (18, 36),
  (18, 59),
  (18, 41),
  (19, 14),
  (19, 4),
  (19, 33),
  (19, 31),
  (19, 36),
  (19, 60),
  (19, 41),
  (20, 14),
  (20, 15),
  (20, 32),
  (20, 33),
  (20, 59),
  (20, 41),
  (21, 2),
  (21, 17),
  (21, 18),
  (21, 30),
  (21, 36),
  (21, 41),
  (22, 2),
  (22, 18),
  (22, 30),
  (22, 33),
  (22, 44),
  (22, 36),
  (22, 41),
  (23, 2),
  (23, 18),
  (23, 36),
  (23, 40),
  (23, 41),
  (23, 59),
  (24, 8),
  (24, 20),
  (24, 31),
  (24, 3),
  (24, 24),
  (24, 25),
  (24, 41),
  (25, 8),
  (25, 31),
  (25, 24),
  (25, 25),
  (25, 41),
  (26, 5),
  (26, 19),
  (26, 34),
  (26, 59),
  (26, 36),
  (26, 41),
  (26, 70),
  (27, 5),
  (27, 19),
  (27, 34),
  (27, 59),
  (27, 41),
  (28, 5),
  (28, 19),
  (28, 34),
  (28, 59),
  (28, 41),
  (28, 70),
  (29, 28),
  (29, 9),
  (29, 59),
  (29, 41),
  (30, 28),
  (30, 29),
  (30, 3),
  (30, 9),
  (30, 41),
  (31, 28),
  (31, 9),
  (31, 59),
  (31, 41),
  (31, 63),
  (32, 53),
  (32, 54),
  (32, 55),
  (32, 56),
  (32, 57),
  (32, 10),
  (33, 54),
  (33, 55),
  (33, 1),
  (33, 39),
  (33, 57),
  (33, 10),
  (34, 53),
  (34, 56),
  (34, 10),
  (34, 57),
  (34, 2),
  (35, 53),
  (35, 57),
  (35, 10),
  (36, 53),
  (36, 56),
  (36, 10),
  (36, 57),
  (37, 48),
  (37, 10),
  (37, 2),
  (37, 47),
  (37, 69),
  (38, 48),
  (38, 10),
  (38, 47),
  (38, 69),
  (38, 2),
  (39, 48),
  (39, 10),
  (39, 2),
  (39, 46),
  (39, 47),
  (40, 2),
  (40, 10),
  (40, 43),
  (40, 45),
  (40, 30),
  (40, 36),
  (40, 38),
  (41, 10),
  (41, 2),
  (41, 43),
  (41, 44),
  (41, 36),
  (41, 38),
  (42, 10),
  (42, 2),
  (42, 45),
  (42, 30),
  (42, 41),
  (43, 10),
  (43, 2),
  (43, 43),
  (43, 44),
  (43, 36),
  (43, 40),
  (44, 2),
  (44, 51),
  (44, 50),
  (44, 49),
  (44, 6),
  (44, 36),
  (45, 2),
  (45, 49),
  (45, 50),
  (45, 51),
  (45, 36),
  (45, 59),
  (45, 70),
  (46, 2),
  (46, 51),
  (46, 49),
  (46, 50),
  (46, 63),
  (47, 2),
  (47, 51),
  (47, 50),
  (47, 63),
  (48, 67),
  (48, 68),
  (48, 61),
  (48, 10),
  (49, 67),
  (49, 68),
  (49, 61),
  (49, 70),
  (50, 67),
  (50, 68),
  (50, 61),
  (50, 10),
  (51, 36),
  (51, 37),
  (51, 38),
  (51, 39),
  (51, 40),
  (51, 41),
  (52, 36),
  (52, 37),
  (52, 40),
  (52, 39),
  (52, 41),
  (53, 40),
  (53, 36),
  (53, 39),
  (53, 41)
ON CONFLICT DO NOTHING;

-- 10. RESUMES (Bảng lưu trữ thông tin CV của 20 ứng viên kèm nội dung trích xuất)
INSERT INTO resumes (id, title, file_url, original_file_name, stored_file_name, content_type, file_size, is_default, candidate_id, extracted_text, parsing_status, created_at, updated_at) VALUES
  (1, 'CV Nguyễn Văn An - Java Backend Developer', '/api/v1/resumes/files/candidate-1.pdf', 'CV_01_NguyenVanAn_JavaBackend.pdf', 'candidate-1.pdf', 'application/pdf', 85000, TRUE, 1, 'Nguyễn Văn An
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Java Backend Developer
Vị trí mong muốn: Java Backend
Developer
Email: nguyenvanan.dev@gmail.com | SĐT: 0981123456 | Địa điểm: Hà Nội
Số năm KN: 2 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Lập trình viên Java Backend với 2 năm kinh nghiệm thực chiến phát triển các hệ thống dịch vụ RESTful API bằng Spring
Boot và CSDL MySQL. Nắm vững tư duy lập trình hướng đối tượng OOP, kiến trúc phân tầng
(Controller-Service-Repository), tối ưu hóa truy vấn CSDL và sử dụng thành thạo Git trong quy trình phối hợp nhóm
Agile/Scrum.
Mục tiêu: Mục tiêu ngắn hạn là ứng tuyển vị trí Java Backend Developer tại môi trường chuyên nghiệp để phát huy thế
mạnh về Spring Boot và tối ưu hóa hệ thống. Mục tiêu dài hạn trong 3 năm tới là làm chủ kiến trúc Microservices, hệ
thống phân tán và trở thành Senior Backend Engineer.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Java • Spring Boot • MySQL • Git • RESTful API
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior Java Backend Developer — Công ty TNHH Giải pháp Công nghệ Số Alpha (Mock)
07/2024 - Hiện tại
Phát triển và bảo trì các API quản lý đơn hàng và thanh toán nội bộ bằng Java 17 và Spring Boot 3. Thiết kế schema và
tối ưu hóa câu truy vấn CSDL MySQL, giảm thời gian phản hồi API trung bình 25%. Viết tài liệu API chuẩn
OpenAPI/Swagger và phối hợp chặt chẽ với đội ngũ Frontend.
Thực tập sinh Java Backend (Java Intern) — Công ty Cổ phần Phần mềm TechNova
(Mock)
10/2023 - 05/2024
Tham gia bảo trì module quản lý người dùng và phân quyền JWT. Học hỏi và áp dụng quy trình kiểm thử mã nguồn Unit
Testing với JUnit 5 và Mockito. Sử dụng Git để quản lý phiên bản mã nguồn theo mô hình Gitflow.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Hệ thống Bán hàng Thương mại Điện tử E-Shop (Backend Developer chính)
Công nghệ sử dụng: Java 17, Spring Boot, Spring Data JPA, MySQL, Redis, Git, RESTful API
Mô tả: Xây dựng hệ thống backend hoàn chỉnh cho website bán hàng trực tuyến gồm các phân hệ: Quản lý sản phẩm,
Giỏ hàng, Đặt hàng, Tích hợp cổng thanh toán mô phỏng và Xác thực người dùng bằng JWT. Xử lý đồng thời hơn 500
yêu cầu/giây với Redis Cache.
Ứng dụng Quản lý Thư viện Trực tuyến (LibManager) (Lập trình viên Đồ án tốt nghiệp)
Công nghệ sử dụng: Java, Spring Boot, MySQL, Thymeleaf, Git
Mô tả: Phát triển hệ thống tra cứu sách, quản lý mượn trả và tự động gửi email nhắc hạn cho bạn đọc. Áp dụng chuẩn
bảo mật Spring Security và kiểm thử Unit Test đạt độ bao phủ mã nguồn 75%.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2024
Bằng cấp: Kỹ sư Công nghệ Thông tin (Loại Giỏi)
 Chứng chỉ chuyên môn:
• Oracle Certified Professional: Java SE 11 Developer (2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 'CV Trần Thị Bích - Frontend ReactJS Developer', '/api/v1/resumes/files/candidate-2.pdf', 'CV_02_TranThiBich_ReactFrontend.pdf', 'candidate-2.pdf', 'application/pdf', 85000, TRUE, 2, 'Trần Thị Bích
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Frontend ReactJS Developer
Vị trí mong muốn: Frontend Developer
Email: tranthibich.fe@gmail.com | SĐT: 0982234567 | Địa điểm: Hà Nội
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Lập trình viên Frontend có hơn 1 năm kinh nghiệm phát triển giao diện web với ReactJS, TypeScript và Tailwind CSS. Có
thế mạnh về việc chuyển đổi bản vẽ Figma thành giao diện chuẩn xác, tối ưu hóa trải nghiệm người dùng và responsive
trên đa thiết bị.
Mục tiêu: Mong muốn cống hiến năng lực lập trình giao diện tại các công ty công nghệ sản phẩm, không ngừng nâng cao
kỹ năng Next.js và Web Performance Optimization.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: ReactJS • JavaScript • TypeScript • HTML • CSS • Tailwind CSS • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior Frontend Developer — Công ty Cổ phần Giải pháp Web VinaCloud (Mock)
06/2024 - Hiện tại
Xây dựng các màn hình Dashboard quản trị và cổng khách hàng sử dụng ReactJS và Tailwind CSS. Kết nối hơn 40
RESTful API từ backend, xử lý state bằng Redux Toolkit.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Bảng điều khiển Quản trị Doanh nghiệp (BizDashboard) (Frontend Developer)
Công nghệ sử dụng: ReactJS, TypeScript, Tailwind CSS, Chart.js, Git
Mô tả: Thiết kế và lập trình giao diện trực quan hóa các chỉ số tài chính, biểu đồ doanh thu và quản lý danh sách đơn
hàng cho hơn 2.000 người dùng doanh nghiệp.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Công nghệ - ĐHQGHN — Chuyên ngành: Khoa học Máy tính
Tốt nghiệp: 2024
Bằng cấp: Cử nhân Khoa học Máy tính (Loại Khá)
 Chứng chỉ chuyên môn:
• Meta Front-End Developer Professional Certificate (Coursera - 2024)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 'CV Lê Hoàng Long - Fullstack Developer (Node.js & ReactJS)', '/api/v1/resumes/files/candidate-3.pdf', 'CV_03_LeHoangLong_Fullstack.pdf', 'candidate-3.pdf', 'application/pdf', 85000, TRUE, 3, 'Lê Hoàng Long
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Fullstack Developer (Node.js & ReactJS)
Vị trí mong muốn: Fullstack Developer
Email: lehoanglong.dev@gmail.com | SĐT: 0983345678 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 2 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư phần mềm Fullstack có 2 năm kinh nghiệm làm chủ hệ sinh thái JavaScript/TypeScript với Node.js, Express,
ReactJS và MongoDB. Khả năng phát triển trọn vẹn sản phẩm từ thiết kế CSDL đến hiện thực hóa giao diện.
Mục tiêu: Trở thành Senior Fullstack Engineer có khả năng thiết kế kiến trúc hệ thống quy mô lớn, thành thạo Cloud và
DevOps.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Node.js • Express.js • ReactJS • JavaScript • TypeScript • MongoDB • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Fullstack Developer — Công ty Công nghệ Saigon Digital Solutions (Mock)
09/2023 - Hiện tại
Phát triển các ứng dụng đặt lịch hẹn và quản lý khách hàng cho đối tác quốc tế. Xây dựng REST API với Node.js/Express
và giao diện ReactJS.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Nền tảng Quản lý Đặt bàn Nhà hàng (TableBooking) (Fullstack Developer)
Công nghệ sử dụng: Node.js, Express, ReactJS, MongoDB, Socket.io, Git
Mô tả: Xây dựng ứng dụng đặt bàn thời gian thực, tự động cập nhật trạng thái bàn trống qua WebSockets và gửi thông
báo xác nhận.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Khoa học Tự nhiên - ĐHQG TP.HCM — Chuyên ngành: Kỹ thuật Phần mềm
Tốt nghiệp: 2023
Bằng cấp: Cử nhân Kỹ thuật Phần mềm
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 'CV Phạm Minh Đức - Senior Data Engineer', '/api/v1/resumes/files/candidate-4.pdf', 'CV_04_PhamMinhDuc_DataEngineer.pdf', 'candidate-4.pdf', 'application/pdf', 85000, TRUE, 4, 'Phạm Minh Đức
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Senior Data Engineer
Vị trí mong muốn: Data Engineer
Email: phamminhduc.de@gmail.com | SĐT: 0984456789 | Địa điểm: Hà Nội
Số năm KN: 3 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư dữ liệu với 3 năm kinh nghiệm xây dựng các đường ống dữ liệu (ETL pipelines) quy mô lớn bằng Python, Apache
Spark, Airflow và PostgreSQL. Thành thạo lập mô hình dữ liệu Data Lakehouse trên AWS.
Mục tiêu: Định hướng trở thành Lead Data Architect, làm chủ các giải pháp dữ liệu thời gian thực và nền tảng dữ liệu
phân tán đám mây.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Python • SQL • Apache Spark • Apache Airflow • Apache Kafka • PostgreSQL • Docker • AWS
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Data Engineer — Công ty Cổ phần Giải pháp Dữ liệu DataX (Mock)
06/2022 - Hiện tại
Xây dựng và vận hành hơn 50 DAGs trên Apache Airflow để thu thập dữ liệu giao dịch từ nhiều nguồn về kho dữ liệu tập
trung. Tối ưu hóa các tác vụ Apache Spark giúp giảm 40% thời gian xử lý theo lô.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Hệ thống Phân tích Dữ liệu Khách hàng Bán lẻ (Chủ trì Kỹ thuật Dữ liệu)
Công nghệ sử dụng: Python, Spark, Airflow, Kafka, PostgreSQL, AWS S3, Docker
Mô tả: Xây dựng luồng dữ liệu thời gian thực tiếp nhận sự kiện clickstream của người dùng và hợp nhất với dữ liệu đơn
hàng để tạo bảng dữ liệu 360 độ khách hàng.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Khoa học Dữ liệu và Trí tuệ Nhân tạo
Tốt nghiệp: 2022
Bằng cấp: Kỹ sư Khoa học Dữ liệu (Loại Giỏi)
 Chứng chỉ chuyên môn:
• AWS Certified Data Analytics - Specialty (2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 'CV Đỗ Thu Thảo - Data Analyst (BI & Business Analytics)', '/api/v1/resumes/files/candidate-5.pdf', 'CV_05_DoThuThao_DataAnalyst.pdf', 'candidate-5.pdf', 'application/pdf', 85000, TRUE, 5, 'Đỗ Thu Thảo
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Data Analyst (BI & Business Analytics)
Vị trí mong muốn: Data Analyst
Email: dothuthao.da@gmail.com | SĐT: 0985567890 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Chuyên viên phân tích dữ liệu có 1 năm kinh nghiệm trong lĩnh vực thương mại và bán lẻ. Kỹ năng thành thạo về viết truy
vấn SQL phức tạp, xử lý dữ liệu với Python (Pandas) và thiết kế báo cáo trực quan trên Power BI.
Mục tiêu: Phát triển thành Senior Business Intelligence Specialist, tận dụng dữ liệu để đưa ra các đề xuất chiến lược tối
ưu doanh thu cho doanh nghiệp.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Data Analysis • SQL • Python • Power BI • Microsoft Excel
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior Data Analyst — Chuỗi Bán lẻ Thời trang RetailPlus (Mock)
05/2024 - Hiện tại
Phân tích doanh số bán hàng, tồn kho và hiệu quả khuyến mãi định kỳ. Thiết kế hệ thống Dashboard tự động trên Power
BI phục vụ giám đốc kinh doanh.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Báo cáo Phân khúc Khách hàng RFM (Data Analyst)
Công nghệ sử dụng: SQL, Python, Power BI, Excel
Mô tả: Phân chia hơn 100.000 khách hàng thành các nhóm giá trị dựa trên mô hình RFM, giúp bộ phận Marketing tăng
18% tỷ lệ chuyển đổi email marketing.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Kinh tế TP. Hồ Chí Minh (UEH) — Chuyên ngành: Hệ thống Thông tin Quản lý
Tốt nghiệp: 2024
Bằng cấp: Cử nhân Kinh tế
 Chứng chỉ chuyên môn:
• Microsoft Certified: Power BI Data Analyst Associate (PL-300) (2024)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 'CV Vũ Đình Tuấn - DevOps & Cloud Engineer', '/api/v1/resumes/files/candidate-6.pdf', 'CV_06_VuDinhTuan_DevOps.pdf', 'candidate-6.pdf', 'application/pdf', 85000, TRUE, 6, 'Vũ Đình Tuấn
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
DevOps & Cloud Engineer
Vị trí mong muốn: DevOps Engineer
Email: vudinhtuan.devops@gmail.com | SĐT: 0986678901 | Địa điểm: Hà Nội
Số năm KN: 3 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư DevOps có 3 năm kinh nghiệm thiết lập quy trình tự động hóa CI/CD, quản trị hạ tầng container với Docker và
Kubernetes trên nền tảng AWS. Thành thạo cấu hình máy chủ Linux và tự động hóa với Git.
Mục tiêu: Trở thành Cloud Solutions Architect, làm chủ hạ tầng đám mây phân tán và bảo mật DevSecOps.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Docker • Kubernetes • AWS • CI/CD • Linux • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
DevOps Engineer — Công ty Cổ phần Giải pháp Đám mây CloudWorks (Mock)
07/2022 - Hiện tại
Xây dựng đường ống CI/CD bằng GitLab CI cho hơn 20 microservices. Quản trị và giám sát cụm Kubernetes chạy trên
AWS EKS, thiết lập cảnh báo Prometheus/Grafana.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Tự động hóa Triển khai Hạ tầng Microservices (DevOps Engineer)
Công nghệ sử dụng: Docker, Kubernetes, AWS, GitLab CI, Linux, Bash Script
Mô tả: Chuyển đổi toàn bộ quy trình phát hành thủ công sang CI/CD tự động, giảm thời gian triển khai từ 45 phút xuống
dưới 5 phút mà không gây gián đoạn dịch vụ.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bưu chính Viễn thông (PTIT) — Chuyên ngành: An toàn Thông tin
Tốt nghiệp: 2022
Bằng cấp: Kỹ sư CNTT
 Chứng chỉ chuyên môn:
• Certified Kubernetes Administrator (CKA) (2023)
• AWS Certified Solutions Architect – Associate (2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 'CV Hoàng Hải Yến - Software QA Engineer (Manual & API Testing)', '/api/v1/resumes/files/candidate-7.pdf', 'CV_07_HoangHaiYen_QATester.pdf', 'candidate-7.pdf', 'application/pdf', 85000, TRUE, 7, 'Hoàng Hải Yến
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Software QA Engineer (Manual & API Testing)
Vị trí mong muốn: Software Tester
Email: hoanghaiyen.qa@gmail.com | SĐT: 0987789012 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư kiểm thử phần mềm cẩn thận, có kỹ năng thiết kế Test Case, kiểm thử chức năng và kiểm thử API bằng Postman.
Nắm chắc quy trình theo dõi lỗi trên Jira và kiến thức cơ sở dữ liệu SQL phục vụ đối soát dữ liệu.
Mục tiêu: Phát triển chuyên sâu kỹ năng kiểm thử tự động Automation Testing và đạt chứng chỉ quốc tế ISTQB Advanced
Level.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Manual Testing • Postman • SQL • JIRA
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior QA Tester — Công ty TNHH Kiểm định Chất lượng Phần mềm TestPro (Mock)
03/2024 - Hiện tại
Viết Test Case và thực hiện kiểm thử chức năng cho ứng dụng web và di động. Sử dụng Postman để kiểm thử tính đúng
đắn của các RESTful API.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Kiểm thử Ứng dụng Quản lý Khách sạn HotelHub (QA Tester)
Công nghệ sử dụng: Manual Testing, Postman, JIRA, SQL Server
Mô tả: Thiết kế hơn 150 test case cho các luồng đặt phòng, thanh toán và hủy phòng; phát hiện và báo cáo thành công
hơn 40 lỗi giao diện và logic.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Công nghiệp TP. Hồ Chí Minh (IUH) — Chuyên ngành: Hệ thống Thông tin
Tốt nghiệp: 2024
Bằng cấp: Cử nhân CNTT
 Chứng chỉ chuyên môn:
• ISTQB Certified Tester Foundation Level (CTFL) (2024)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (8, 'CV Bùi Quốc Trọng - Mobile Developer (Flutter / Dart)', '/api/v1/resumes/files/candidate-8.pdf', 'CV_08_BuiQuocTrong_MobileFlutter.pdf', 'candidate-8.pdf', 'application/pdf', 85000, TRUE, 8, 'Bùi Quốc Trọng
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Mobile Developer (Flutter / Dart)
Vị trí mong muốn: Mobile Developer
Email: buiquoctrong.mobile@gmail.com | SĐT: 0988890123 | Địa điểm: Đà Nẵng
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Lập trình viên ứng dụng di động với hơn 1 năm chuyên sâu Flutter và Dart. Có kinh nghiệm xây dựng ứng dụng đa nền
tảng iOS/Android với giao diện mượt mà và tích hợp RESTful API.
Mục tiêu: Phát triển các ứng dụng di động hữu ích có hàng triệu lượt tải, nắm vững Native Android/iOS để tối ưu hiệu
năng chuyên sâu.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Flutter • Dart • RESTful API • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior Flutter Developer — Công ty Phát triển Ứng dụng Danang AppStudio (Mock)
04/2024 - Hiện tại
Xây dựng các màn hình tính năng cho ứng dụng theo dõi sức khỏe và thể thao bằng Flutter. Áp dụng Bloc pattern để
quản lý trạng thái.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Ứng dụng Đặt Xe và Giao Hàng FastMove (Mobile Developer)
Công nghệ sử dụng: Flutter, Dart, Google Maps API, RESTful API, Git
Mô tả: Lập trình giao diện khách hàng và tài xế, hiển thị vị trí phương tiện thời gian thực trên bản đồ và thông báo chuyến
đi.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa - Đại học Đà Nẵng — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2024
Bằng cấp: Kỹ sư CNTT
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 'CV Nguyễn Hải Nam - .NET Software Engineer (C# / ASP.NET Core)', '/api/v1/resumes/files/candidate-9.pdf', 'CV_09_NguyenHaiNam_DotNet.pdf', 'candidate-9.pdf', 'application/pdf', 85000, TRUE, 9, 'Nguyễn Hải Nam
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
.NET Software Engineer (C# / ASP.NET Core)
Vị trí mong muốn: .NET Developer
Email: nguyenhainam.dotnet@gmail.com | SĐT: 0989901234 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 2 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư phần mềm .NET có 2 năm kinh nghiệm lập trình C#, xây dựng các RESTful Web API bằng ASP.NET Core và
tương tác với cơ sở dữ liệu SQL Server. Áp dụng nguyên lý Clean Architecture và Entity Framework Core.
Mục tiêu: Trở thành chuyên gia kiến trúc giải pháp công nghệ Microsoft .NET trong các hệ sinh thái tài chính và doanh
nghiệp lớn.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: C# • .NET Core • SQL Server • RESTful API • Docker • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Software Engineer .NET — Công ty Cổ phần Giải pháp Phần mềm EnterpriseNet (Mock)
08/2023 - Hiện tại
Tham gia phát triển các API dịch vụ tài chính cho đối tác bảo hiểm sử dụng .NET 8 và SQL Server. Viết Unit Test và đóng
gói dịch vụ với Docker.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Hệ thống Quản lý Hợp đồng Bảo hiểm Điện tử (Backend .NET Developer)
Công nghệ sử dụng: C#, ASP.NET Core Web API, SQL Server, Entity Framework, Git
Mô tả: Xây dựng các module phát hành hợp đồng, tính phí tự động và xuất hóa đơn điện tử cho hơn 50.000 hợp đồng
mỗi năm.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh (HCMUTE) — Chuyên ngành: Công nghệ
Thông tin
Tốt nghiệp: 2023
Bằng cấp: Kỹ sư Công nghệ Thông tin
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 'CV Phan Thanh Hương - IT Business Analyst (Agile / Banking & FinTech)', '/api/v1/resumes/files/candidate-10.pdf', 'CV_10_PhanThanhHuong_BusinessAnalyst.pdf', 'candidate-10.pdf', 'application/pdf', 85000, TRUE, 10, 'Phan Thanh Hương
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
IT Business Analyst (Agile / Banking & FinTech)
Vị trí mong muốn: Business Analyst
Email: phanthanhhuong.ba@gmail.com | SĐT: 0981012345 | Địa điểm: Hà Nội
Số năm KN: 3 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Chuyên viên phân tích nghiệp vụ phần mềm có 3 năm kinh nghiệm trong các dự án Chuyển đổi số, Ngân hàng và Bán lẻ.
Thành thạo khảo sát yêu cầu, vẽ luồng quy trình nghiệp vụ (BPMN) và viết tài liệu User Story chuẩn Agile/Scrum.
Mục tiêu: Định hướng trở thành Senior Product Manager, dẫn dắt các sản phẩm số mang lại giá trị thiết thực cho hàng
triệu người dùng.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Business Analysis • Requirement Analysis • Agile/Scrum • SQL • Stakeholder Management
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
IT Business Analyst — Công ty Tư vấn Giải pháp Số FinConsult (Mock)
06/2022 - Hiện tại
Thu thập yêu cầu nghiệp vụ từ khách hàng ngân hàng, phân tích tính khả thi và tài liệu hóa thành Product Backlog. Phối
hợp với đội ngũ Dev/QA trong các buổi Sprint Planning và Review.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Nền tảng Mở Tài khoản Trực tuyến (eKYC Banking) (Lead Business Analyst)
Công nghệ sử dụng: Business Analysis, BPMN, Jira, Confluence, SQL
Mô tả: Xây dựng toàn bộ luồng nghiệp vụ định danh khách hàng điện tử (eKYC) giúp ngân hàng giảm 80% thời gian đăng
ký tài khoản cho khách hàng mới.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Ngoại Thương Hà Nội (FTU) — Chuyên ngành: Kinh tế Đối ngoại & Hệ thống
Thông tin
Tốt nghiệp: 2022
Bằng cấp: Cử nhân Kinh tế (Loại Giỏi)
 Chứng chỉ chuyên môn:
• ECBA (Entry Certificate in Business Analysis) - IIBA (2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 'CV Ngô Văn Khiêm - Python Developer (Django / FastAPI)', '/api/v1/resumes/files/candidate-11.pdf', 'CV_11_NgoVanKhiem_PythonDev.pdf', 'candidate-11.pdf', 'application/pdf', 85000, TRUE, 11, 'Ngô Văn Khiêm
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Python Developer (Django / FastAPI)
Vị trí mong muốn: Python Developer
Email: ngovankhiem.py@gmail.com | SĐT: 0982123456 | Địa điểm: Hà Nội
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Lập trình viên Python có 1 năm kinh nghiệm phát triển các dịch vụ backend với Django REST Framework và FastAPI.
Nắm vững kỹ thuật lập trình hướng đối tượng, thao tác cơ sở dữ liệu PostgreSQL và quản lý mã nguồn bằng Git.
Mục tiêu: Nâng cao kỹ năng lập trình Python hiệu năng cao, hướng đến việc tích hợp các mô hình Machine Learning và
tự động hóa quy trình phần mềm.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Python • Django • FastAPI • PostgreSQL • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior Python Developer — Công ty TNHH Công nghệ PyTech Việt Nam (Mock)
06/2024 - Hiện tại
Xây dựng các RESTful API phục vụ hệ thống quản lý học tập trực tuyến (LMS) bằng Django REST Framework và
PostgreSQL.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Cổng Thông tin Đào tạo và Thi Trực tuyến (Python Backend Developer)
Công nghệ sử dụng: Python, Django, PostgreSQL, Docker, Git
Mô tả: Phát triển phân hệ ngân hàng câu hỏi, tạo đề thi tự động và chấm điểm trắc nghiệm trực tuyến cho hơn 5.000 học
viên.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Khoa học Máy tính
Tốt nghiệp: 2024
Bằng cấp: Cử nhân Khoa học Máy tính
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 'CV Đặng Quỳnh Trang - UI/UX Product Designer', '/api/v1/resumes/files/candidate-12.pdf', 'CV_12_DangQuynhTrang_UIUX.pdf', 'candidate-12.pdf', 'application/pdf', 85000, TRUE, 12, 'Đặng Quỳnh Trang
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
UI/UX Product Designer
Vị trí mong muốn: UI/UX Designer
Email: dangquynhtrang.uiux@gmail.com | SĐT: 0983234567 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 2 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Nhà thiết kế sản phẩm số (UI/UX) với 2 năm kinh nghiệm thiết kế giao diện ứng dụng di động và web trên công cụ Figma.
Thành thạo nghiên cứu người dùng, xây dựng User Persona, thiết kế Wireframe, Prototype tương tác cao và xây dựng
Design System đồng nhất.
Mục tiêu: Tạo ra các sản phẩm số có trải nghiệm người dùng tinh tế, thân thiện và đóng góp vào sự tăng trưởng của
thương hiệu.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Figma • UI Design • UX Design
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
UI/UX Designer — Studio Sáng tạo Sản phẩm Số PixelPlus (Mock)
07/2023 - Hiện tại
Nghiên cứu nhu cầu người dùng, thiết kế giao diện ứng dụng thương mại điện tử và fintech. Phối hợp với đội ngũ
Frontend để đảm bảo tính khả thi kỹ thuật.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Thiết kế lại Ứng dụng Tài chính Cá nhân MoneySmart (Lead Product Designer)
Công nghệ sử dụng: Figma, FigJam, UI Design, Prototyping
Mô tả: Tái cấu trúc luồng người dùng ghi chép chi tiêu, giảm số bước thao tác từ 5 xuống 3 bước, giúp tăng 22% số
người dùng hoàn thành tác vụ.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Kiến trúc TP. Hồ Chí Minh — Chuyên ngành: Thiết kế Đồ họa & Đa phương tiện
Tốt nghiệp: 2023
Bằng cấp: Cử nhân Thiết kế Đồ họa
 Chứng chỉ chuyên môn:
• Google UX Design Professional Certificate (Coursera - 2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 'CV Trịnh Minh Quân - AI & Machine Learning Engineer', '/api/v1/resumes/files/candidate-13.pdf', 'CV_13_TrinhMinhQuan_AIEngineer.pdf', 'candidate-13.pdf', 'application/pdf', 85000, TRUE, 13, 'Trịnh Minh Quân
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
AI & Machine Learning Engineer
Vị trí mong muốn: AI Engineer
Email: trinhminhquan.ai@gmail.com | SĐT: 0984345678 | Địa điểm: Hà Nội
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư Trí tuệ Nhân tạo với hơn 1 năm nghiên cứu và triển khai các thuật toán Machine Learning và Deep Learning sử
dụng Python và PyTorch. Nắm vững toán học nền tảng, tiền xử lý dữ liệu và đánh giá hiệu năng mô hình AI.
Mục tiêu: Nghiên cứu ứng dụng các mô hình học sâu hiện đại (Transformers, LLMs) vào việc giải quyết các bài toán thực
tế tại Việt Nam.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Python • PyTorch • Machine Learning • Deep Learning • Docker • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior AI Engineer — Viện Nghiên cứu Công nghệ Thông minh SmartAI (Mock)
05/2024 - Hiện tại
Huấn luyện và tinh chỉnh các mô hình phân loại hình ảnh và trích xuất thông tin tài liệu tự động (OCR). Tối ưu hóa kích
thước mô hình để triển khai trên môi trường Docker.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Hệ thống Trích xuất Thông tin Hóa đơn Tự động (InvoiceOCR) (AI Engineer)
Công nghệ sử dụng: Python, PyTorch, OpenCV, Docker, FastAPI
Mô tả: Xây dựng mô hình thị giác máy tính nhận diện và bóc tách các trường thông tin (Số hóa đơn, Ngày, Tổng tiền) đạt
độ chính xác 94% trên tập dữ liệu kiểm thử.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Khoa học Dữ liệu và AI
Tốt nghiệp: 2024
Bằng cấp: Kỹ sư Trí tuệ Nhân tạo (Loại Xuất sắc)
 Chứng chỉ chuyên môn:
• Deep Learning Specialization - DeepLearning.AI (Coursera - 2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 'CV Lương Quốc Huy - PHP / Laravel Web Developer', '/api/v1/resumes/files/candidate-14.pdf', 'CV_14_LuongQuocHuy_PHPDev.pdf', 'candidate-14.pdf', 'application/pdf', 85000, TRUE, 14, 'Lương Quốc Huy
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
PHP / Laravel Web Developer
Vị trí mong muốn: PHP Developer
Email: luongquochuy.php@gmail.com | SĐT: 0985456789 | Địa điểm: Đà Nẵng
Số năm KN: 1 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Lập trình viên PHP có 1 năm kinh nghiệm xây dựng ứng dụng web với Laravel Framework và cơ sở dữ liệu MySQL. Nắm
chắc cấu trúc MVC, Eloquent ORM và kỹ năng xây dựng giao diện HTML/CSS/JavaScript cơ bản.
Mục tiêu: Trở thành lập trình viên backend chuyên nghiệp, làm chủ các kiến trúc web hiện đại và công nghệ mở rộng tải
cao.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: PHP • Laravel • MySQL • HTML • CSS • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Junior PHP Developer — Công ty Phần mềm Danang WebTech (Mock)
06/2024 - Hiện tại
Bảo trì và phát triển tính năng cho các website thương mại điện tử vừa và nhỏ sử dụng Laravel 10 và CSDL MySQL.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Trang Web Đặt Tour Du lịch Trực tuyến (Web Developer)
Công nghệ sử dụng: PHP, Laravel, MySQL, Bootstrap, Git
Mô tả: Phát triển hệ thống tra cứu tour, đặt lịch và quản trị đơn hàng với phân quyền đa cấp bậc cho đại lý du lịch.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa - Đại học Đà Nẵng — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2024
Bằng cấp: Kỹ sư Công nghệ Thông tin
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 'CV Tạ Thị Mai Anh - Fresher Java Software Engineer', '/api/v1/resumes/files/candidate-15.pdf', 'CV_15_TaThiMaiAnh_FresherJava.pdf', 'candidate-15.pdf', 'application/pdf', 85000, TRUE, 15, 'Tạ Thị Mai Anh
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Fresher Java Software Engineer
Vị trí mong muốn: Java Developer
Email: tathimaianh.fresher@gmail.com | SĐT: 0986567890 | Địa điểm: Hà Nội
Số năm KN: 0 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Sinh viên mới tốt nghiệp loại Giỏi chuyên ngành CNTT Đại học Bách Khoa Hà Nội. Nắm vững kiến thức nền tảng về Java
Core, Lập trình hướng đối tượng OOP, Cấu trúc dữ liệu và Giải thuật. Đã hoàn thành đồ án tốt nghiệp ứng dụng Spring
Boot và MySQL.
Mục tiêu: Tìm kiếm cơ hội việc làm vị trí Fresher Java Developer để vận dụng kiến thức đại học vào dự án thực tế, sẵn
sàng học hỏi và cống hiến lâu dài.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Java • Spring Boot • MySQL • Data Structures • Algorithms • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Thực tập sinh Nghiên cứu Phần mềm — Trung tâm R&D; Phần mềm Bách Khoa (Mock)
01/2024 - 05/2024
Tham gia nghiên cứu và xây dựng module phân tích mã nguồn tự động, rèn luyện tư duy thuật toán và viết code chuẩn
mực.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Đồ án Tốt nghiệp: Hệ thống Điểm danh Sinh viên Tự động (Trưởng nhóm & Lập trình Backend)
Công nghệ sử dụng: Java, Spring Boot, MySQL, Git
Mô tả: Xây dựng hệ thống backend quản lý lớp học, lịch học và ghi nhận dữ liệu điểm danh đạt điểm 9.5 bảo vệ đồ án tốt
nghiệp.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Khoa học Máy tính
Tốt nghiệp: 2024
Bằng cấp: Kỹ sư Khoa học Máy tính (GPA 3.65/4.0 - Loại Giỏi)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 'CV Dương Văn Hùng - Senior Java Backend Engineer / Tech Lead', '/api/v1/resumes/files/candidate-16.pdf', 'CV_16_DuongVanHung_SeniorJava.pdf', 'candidate-16.pdf', 'application/pdf', 85000, TRUE, 16, 'Dương Văn Hùng
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Senior Java Backend Engineer / Tech Lead
Vị trí mong muốn: Java Backend
Developer
Email: duongvanhung.techlead@gmail.com | SĐT: 0987678901 | Địa điểm: Hà Nội
Số năm KN: 5 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư trưởng Backend với hơn 5 năm kinh nghiệm thiết kế kiến trúc hệ thống phân tán chịu tải cao, Microservices bằng
Java, Spring Boot, PostgreSQL, Kafka và Kubernetes. Có năng lực dẫn dắt đội ngũ kỹ thuật và tối ưu hóa hệ thống giao
dịch quy mô lớn.
Mục tiêu: Đảm nhận vị trí Technical Architect / Tech Lead để xây dựng nền tảng công nghệ lõi vững chắc cho các sản
phẩm số quy mô hàng triệu người dùng.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Java • Spring Boot • Microservices • PostgreSQL • Apache Kafka • Redis • Docker • Kubernetes •
Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Senior Java Developer / Module Lead — Công ty Cổ phần Công nghệ Thanh toán
PayGlobal (Mock)
03/2021 - Hiện tại
Chịu trách nhiệm kiến trúc dịch vụ thanh toán lõi (Core Payment Service), xử lý trung bình 2 triệu giao dịch/ngày. Dẫn dắt
đội ngũ 6 kỹ sư phần mềm.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Tái cấu trúc Hệ thống Monolith sang Microservices (Technical Lead)
Công nghệ sử dụng: Java 17, Spring Boot, Kafka, Redis, PostgreSQL, Kubernetes
Mô tả: Dẫn dắt chuyển đổi thành công hệ thống cũ sang 12 microservices độc lập, tăng 300% khả năng mở rộng và giảm
90% thời gian downtime hệ thống.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa Hà Nội — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2020
Bằng cấp: Kỹ sư Công nghệ Thông tin
 Chứng chỉ chuyên môn:
• Oracle Certified Master, Java SE Enterprise Architect (2022)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 'CV Mai Thị Phương Linh - Frontend Developer Intern', '/api/v1/resumes/files/candidate-17.pdf', 'CV_17_MaiThiPhuongLinh_InternFrontend.pdf', 'candidate-17.pdf', 'application/pdf', 85000, TRUE, 17, 'Mai Thị Phương Linh
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Frontend Developer Intern
Vị trí mong muốn: Frontend Developer
Email: maithiphuonglinh.intern@gmail.com | SĐT: 0988789012 | Địa điểm: Hà Nội
Số năm KN: 0 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Sinh viên năm cuối ngành Công nghệ Thông tin Đại học Công nghệ - ĐHQGHN. Nắm chắc HTML5, CSS3, JavaScript cơ
bản và thư viện ReactJS. Tinh thần ham học hỏi, mong muốn tìm kiếm vị trí thực tập để tích lũy kinh nghiệm thực tế.
Mục tiêu: Hoàn thành tốt kỳ thực tập doanh nghiệp, trở thành nhân viên chính thức ở vị trí Frontend Developer.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: ReactJS • JavaScript • HTML • CSS • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Chưa có kinh nghiệm làm việc chính thức tại doanh nghiệp (Ứng viên sinh viên / Thực tập sinh).
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Website Xem Phim Trực tuyến Cá nhân (MovieTrailer) (Lập trình viên cá nhân)
Công nghệ sử dụng: ReactJS, JavaScript, HTML, CSS, TheMovieDB API, Git
Mô tả: Xây dựng website tra cứu danh sách phim, xem trailer và lưu danh sách phim yêu thích sử dụng React Hooks và
kết nối API công khai.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Công nghệ - ĐHQGHN — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2025
Bằng cấp: Sinh viên năm cuối (Dự kiến tốt nghiệp 2025)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 'CV Đinh Quang Khải - Golang Backend Developer (High Concurrency)', '/api/v1/resumes/files/candidate-18.pdf', 'CV_18_DinhQuangKhai_GolangDev.pdf', 'candidate-18.pdf', 'application/pdf', 85000, TRUE, 18, 'Đinh Quang Khải
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Golang Backend Developer (High Concurrency)
Vị trí mong muốn: Backend Developer
Email: dinhquangkhai.go@gmail.com | SĐT: 0989890123 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 3 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư Backend với 3 năm kinh nghiệm lập trình Go (Golang), chuyên sâu xử lý concurrency (Goroutines, Channels), xây
dựng các microservices hiệu năng cao và độ trễ thấp.
Mục tiêu: Phát triển các hệ thống chịu tải hàng trăm nghìn RPS trong lĩnh vực Game Server hoặc Fintech.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Go • Microservices • Redis • MySQL • Docker • Linux • Git
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Backend Engineer (Go) — Công ty Cổ phần Nền tảng Trực tuyến GameServer Corp
(Mock)
08/2022 - Hiện tại
Phát triển các dịch vụ matchmaking và xếp hạng thời gian thực cho trò chơi trực tuyến. Tối ưu hóa bộ nhớ và độ trễ phản
hồi qua mạng gRPC.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Hệ thống Bảng Xếp hạng Thời gian Thực (Real-time Leaderboard) (Chủ trì Backend)
Công nghệ sử dụng: Go, Redis Sorted Sets, gRPC, Docker, MySQL
Mô tả: Xử lý cập nhật điểm số và truy xuất thứ hạng cho hơn 500.000 người dùng đồng thời với độ trễ dưới 10ms.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Bách Khoa - ĐHQG TP.HCM — Chuyên ngành: Khoa học Máy tính
Tốt nghiệp: 2022
Bằng cấp: Kỹ sư Khoa học Máy tính
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 'CV Đoàn Thảo My - Automation Test Engineer (Java / Selenium)', '/api/v1/resumes/files/candidate-19.pdf', 'CV_19_DoanThaoMy_AutomationQA.pdf', 'candidate-19.pdf', 'application/pdf', 85000, TRUE, 19, 'Đoàn Thảo My
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Automation Test Engineer (Java / Selenium)
Vị trí mong muốn: Software Tester
Email: doanthaomy.autoqa@gmail.com | SĐT: 0980901234 | Địa điểm: TP. Hồ Chí Minh
Số năm KN: 2 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Kỹ sư kiểm thử tự động với 2 năm kinh nghiệm xây dựng kịch bản Automation Testing cho ứng dụng web bằng Java,
Selenium WebDriver và tích hợp kiểm thử vào quy trình CI/CD.
Mục tiêu: Phát triển khung kiểm thử tự động toàn diện (Web, Mobile và API) đạt chuẩn quốc tế, nâng cao năng suất phát
hành phần mềm.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Automation Testing • Selenium • Java • Postman • CI/CD • JIRA • SQL
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Automation Test Engineer — Công ty Phần mềm Xuất khẩu GlobalTech VN (Mock)
07/2023 - Hiện tại
Xây dựng và bảo trì bộ kiểm thử hồi quy tự động với hơn 300 test case bằng Selenium Page Object Model, tích hợp chạy
tự động hàng đêm trên Jenkins.
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Tự động hóa Kiểm thử Cổng Thanh toán Ngân hàng (Automation QA)
Công nghệ sử dụng: Java, Selenium WebDriver, TestNG, Jenkins, SQL
Mô tả: Giảm 70% thời gian kiểm thử hồi quy trước mỗi đợt phát hành phiên bản mới, bắt lỗi chính xác 98%.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Khoa học Tự nhiên - ĐHQG TP.HCM — Chuyên ngành: Công nghệ Thông tin
Tốt nghiệp: 2023
Bằng cấp: Cử nhân Công nghệ Thông tin
 Chứng chỉ chuyên môn:
• ISTQB Certified Tester Foundation Level (2023)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 'CV Cao Văn Bách - Data Analyst Intern', '/api/v1/resumes/files/candidate-20.pdf', 'CV_20_CaoVanBach_InternDataAnalyst.pdf', 'candidate-20.pdf', 'application/pdf', 85000, TRUE, 20, 'Cao Văn Bách
[ DỮ LIỆU GIẢ LẬP PHỤC VỤ ĐỒ ÁN TỐT
NGHIỆP ]
Data Analyst Intern
Vị trí mong muốn: Data Analyst
Email: caovanbach.intern@gmail.com | SĐT: 0981901234 | Địa điểm: Hà Nội
Số năm KN: 0 năm
TÓM TẮT NĂNG LỰC & MỤC TIÊU NGHỀ NGHIỆP
Sinh viên năm cuối ngành Khoa học Dữ liệu trong Kinh tế Đại học Kinh tế Quốc dân (NEU). Nắm vững kỹ năng truy vấn
SQL cơ bản, phân tích số liệu trên Microsoft Excel và trực quan hóa Dashboard với Power BI.
Mục tiêu: Tìm kiếm cơ hội thực tập vị trí Data Analyst để cọ xát với dữ liệu kinh doanh thực tế, trau dồi kỹ năng giải quyết
bài toán định lượng.
KỸ NĂNG CHUYÊN MÔN (TECHNICAL SKILLS)
Công nghệ & Công cụ: Data Analysis • SQL • Microsoft Excel • Power BI
KINH NGHIỆM LÀM VIỆC (WORK EXPERIENCE)
Chưa có kinh nghiệm làm việc chính thức tại doanh nghiệp (Ứng viên sinh viên / Thực tập sinh).
DỰ ÁN TIÊU BIỂU (FEATURED PROJECTS)
Nghiên cứu Khảo sát Hành vi Tiêu dùng Trẻ (Gen Z Shopping) (Trưởng nhóm nghiên cứu sinh viên)
Công nghệ sử dụng: SQL, Excel, Power BI
Mô tả: Thu thập và phân tích dữ liệu khảo sát từ hơn 1.200 sinh viên tại Hà Nội, xây dựng báo cáo phân tích thói quen
mua sắm trực tuyến đạt giải Nghiên cứu khoa học sinh viên cấp trường.
HỌC VẤN & BẰNG CẤP (EDUCATION)
Đại học Kinh tế Quốc dân (NEU) — Chuyên ngành: Khoa học Dữ liệu trong Kinh tế &
Kinh doanh
Tốt nghiệp: 2025
Bằng cấp: Sinh viên năm cuối (Dự kiến tốt nghiệp 2025)
', 'SUCCESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, file_url = EXCLUDED.file_url, extracted_text = EXCLUDED.extracted_text, parsing_status = EXCLUDED.parsing_status, updated_at = CURRENT_TIMESTAMP;

-- 11. APPLICATIONS (Dữ liệu ứng tuyển demo)
INSERT INTO applications (id, job_id, candidate_id, cover_letter, resume_url, status, created_at, updated_at) VALUES
  (1, 1, 1, 'Tôi rất quan tâm đến vị trí Java Backend Developer tại FPT Software và tin rằng kỹ năng Spring Boot của mình hoàn toàn phù hợp.', '/api/v1/resumes/files/candidate-1.pdf', 'REVIEWING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (2, 5, 1, 'Kính gửi HR One Mount, tôi muốn ứng tuyển vị trí Backend Engineer để phát triển các dịch vụ thanh toán bán lẻ.', '/api/v1/resumes/files/candidate-1.pdf', 'INTERVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (3, 9, 2, 'Tôi muốn ứng tuyển vị trí Frontend ReactJS Developer tại FPT Software với 1.5 năm kinh nghiệm.', '/api/v1/resumes/files/candidate-2.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (4, 16, 3, 'Kính gửi Orient Software, tôi nộp hồ sơ ứng tuyển vị trí Fullstack Web Engineer.', '/api/v1/resumes/files/candidate-3.pdf', 'ACCEPTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (5, 40, 4, 'Hồ sơ ứng tuyển vị trí Senior Data Engineer tại One Mount Group.', '/api/v1/resumes/files/candidate-4.pdf', 'INTERVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (6, 37, 5, 'Ứng tuyển Data Analyst tại Tiki Corporation, mong muốn đóng góp kỹ năng phân tích dữ liệu bán lẻ.', '/api/v1/resumes/files/candidate-5.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (7, 2, 16, 'Kính gửi Hội đồng Tuyển dụng FPT Software, tôi ứng tuyển vị trí Tech Lead với hơn 5 năm kinh nghiệm dẫn dắt các dự án kiến trúc phân tán.', '/api/v1/resumes/files/candidate-16.pdf', 'INTERVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  -- Dữ liệu kiểm thử bổ sung: 14 ứng viên mẫu cùng nộp vào job_id = 1 (tổng 15 ứng viên) để test phân trang > 10 & xếp hạng AI
  (8, 1, 16, 'Tôi muốn ứng tuyển vị trí Java Backend Developer tại FPT Software với 5 năm kinh nghiệm Java, Spring Boot và kiến trúc phân tán.', '/api/v1/resumes/files/candidate-16.pdf', 'INTERVIEW', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (9, 1, 15, 'Em là sinh viên mới tốt nghiệp chuyên ngành CNTT, ứng tuyển vị trí Java Backend Developer để phát triển kỹ năng Spring Boot và SQL.', '/api/v1/resumes/files/candidate-15.pdf', 'REVIEWING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (10, 1, 19, 'Tôi có 2 năm kinh nghiệm làm việc với Java, Selenium và SQL, mong muốn thử sức ở vị trí Java Backend Developer tại FPT Software.', '/api/v1/resumes/files/candidate-19.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (11, 1, 11, 'Kính gửi HR FPT Software, tôi có kinh nghiệm Backend với Python/Django/FastAPI và mong muốn mở rộng sang hệ sinh thái Java.', '/api/v1/resumes/files/candidate-11.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (12, 1, 6, 'Tôi có 3 năm kinh nghiệm DevOps, Docker, Kubernetes tại Hà Nội và quan tâm đến cơ hội phát triển hệ thống backend Java.', '/api/v1/resumes/files/candidate-6.pdf', 'REVIEWING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (13, 1, 4, 'Tôi có kinh nghiệm xử lý dữ liệu và hệ thống backend tại Hà Nội, muốn ứng tuyển vị trí Java Backend Developer.', '/api/v1/resumes/files/candidate-4.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (14, 1, 18, 'Tôi là lập trình viên Golang Backend với 3 năm kinh nghiệm microservices và Redis, mong muốn ứng tuyển vị trí Backend tại FPT Software.', '/api/v1/resumes/files/candidate-18.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (15, 1, 9, 'Tôi có 2 năm kinh nghiệm .NET/C# Backend, muốn chuyển hướng và ứng tuyển vị trí Java Backend Developer tại FPT Software.', '/api/v1/resumes/files/candidate-9.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (16, 1, 2, 'Tôi có 1 năm kinh nghiệm Frontend ReactJS tại Hà Nội và muốn thử sức với vị trí Java Backend Developer để trở thành Fullstack.', '/api/v1/resumes/files/candidate-2.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (17, 1, 3, 'Tôi là lập trình viên Fullstack Node.js & ReactJS, mong muốn ứng tuyển vị trí Java Backend Developer tại FPT Software.', '/api/v1/resumes/files/candidate-3.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (18, 1, 10, 'Tôi có 3 năm kinh nghiệm IT Business Analyst tại Hà Nội, am hiểu quy trình phát triển phần mềm và muốn tìm hiểu cơ hội backend.', '/api/v1/resumes/files/candidate-10.pdf', 'REJECTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (19, 1, 5, 'Tôi có nền tảng SQL và phân tích dữ liệu, gửi hồ sơ ứng tuyển vị trí Java Backend Developer tại FPT Software.', '/api/v1/resumes/files/candidate-5.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (20, 1, 8, 'Tôi là lập trình viên Mobile Flutter tại Đà Nẵng, mong muốn ứng tuyển vị trí Java Backend Developer tại FPT Software.', '/api/v1/resumes/files/candidate-8.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (21, 1, 14, 'Tôi có 1 năm kinh nghiệm PHP/Laravel tại Đà Nẵng, mong muốn học hỏi và chuyển sang làm Java Backend Developer.', '/api/v1/resumes/files/candidate-14.pdf', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (job_id, candidate_id) DO UPDATE SET cover_letter = EXCLUDED.cover_letter, resume_url = EXCLUDED.resume_url, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP;

-- 12. INTERVIEWS (Dữ liệu lịch phỏng vấn demo)
INSERT INTO interviews (id, application_id, interview_time, location_or_link, interviewer_name, notes, status, created_at, updated_at) VALUES
  (1, (SELECT id FROM applications WHERE job_id = 5 AND candidate_id = 1 LIMIT 1), TIMESTAMP '2026-11-26 09:30:00', 
   'https://meet.google.com/hif-omg-interview', 
   'Hội đồng Tuyển dụng Kỹ thuật One Mount (Trưởng phòng Backend & Tech Lead)', 
   'Phỏng vấn kỹ thuật vòng 1: Trao đổi chuyên sâu về Core Java, Spring Boot, RESTful API và tối ưu hóa CSDL MySQL/PostgreSQL. Ứng viên chuẩn bị laptop có kết nối mạng ổn định, camera và micro hoạt động tốt.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

  (2, (SELECT id FROM applications WHERE job_id = 40 AND candidate_id = 4 LIMIT 1), TIMESTAMP '2026-11-27 14:00:00', 
   'Tầng 12, Tòa nhà Symphony, Đường Chu Huy Mân, Khu đô thị Vinhomes Riverside, Long Biên, Hà Nội', 
   'Anh Trần Quốc Tuấn - Head of Data Platform & Data Engineering', 
   'Phỏng vấn trực tiếp tại văn phòng trụ sở. Vui lòng mang CCCD/CMND để nhận thẻ khách tại quầy lễ tân tầng 1. Nội dung trao đổi: Thiết kế kiến trúc Data Lakehouse, Apache Spark và Airflow.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

  (3, (SELECT id FROM applications WHERE job_id = 2 AND candidate_id = 16 LIMIT 1), TIMESTAMP '2026-11-28 15:30:00', 
   'https://teams.microsoft.com/l/meetup-join/fptsoftware-techlead-interview', 
   'Ban Giám đốc Công nghệ FPT Software & Project Director', 
   'Phỏng vấn vòng cuối vị trí Tech Lead: Đánh giá năng lực thiết kế High-Level Architecture, kiến trúc phân tán chịu tải cao (High Concurrency), Apache Kafka, Microservices và kỹ năng quản lý đội ngũ kỹ sư.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

  (4, (SELECT id FROM applications WHERE job_id = 1 AND candidate_id = 16 LIMIT 1), TIMESTAMP '2026-12-28 14:00:00', 
   'https://meet.google.com/hif-fpt-java-backend', 
   'Hội đồng Tuyển dụng Backend FPT Software (Tech Lead & HR)', 
   'Phỏng vấn kỹ thuật vị trí Java Backend Developer: Trao đổi về Java 17, Spring Boot, Microservices, PostgreSQL/MySQL và kinh nghiệm triển khai hệ thống thực tế.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET
  application_id = EXCLUDED.application_id,
  interview_time = EXCLUDED.interview_time,
  location_or_link = EXCLUDED.location_or_link,
  interviewer_name = EXCLUDED.interviewer_name,
  notes = EXCLUDED.notes,
  status = EXCLUDED.status;

-- 13. CẬP NHẬT GIÁ TRỊ AUTO-INCREMENT SEQUENCE
-- 13. NOTIFICATIONS (Dữ liệu thông báo cho các vai trò)
INSERT INTO notifications (id, user_id, title, content, type, reference_id, reference_url, is_read, created_at, updated_at) VALUES
  (1, 201, 'Mời phỏng vấn: Backend Engineer (One Mount Group)', 
   'Bạn được mời tham gia phỏng vấn kỹ thuật cho vị trí Backend Engineer vào lúc 09:30 ngày 26/11/2026 qua Google Meet. Vui lòng kiểm tra chi tiết và chuẩn bị đường truyền kết nối.', 
   'INTERVIEW', 1, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 09:30:00', TIMESTAMP '2026-11-22 09:30:00'),

  (2, 201, 'Hồ sơ ứng tuyển đang được xem xét', 
   'Hồ sơ của bạn cho vị trí Java Backend Developer tại FPT Software đã được nhà tuyển dụng tiếp nhận và chuyển sang trạng thái Đang xem xét.', 
   'JOB_STATUS', 1, '/candidate/applications', TRUE, TIMESTAMP '2026-11-21 14:15:00', TIMESTAMP '2026-11-21 14:15:00'),

  (3, 204, 'Mời phỏng vấn trực tiếp: Senior Data Engineer (One Mount)', 
   'Bạn được mời tham dự buổi phỏng vấn trực tiếp tại Tầng 12, Tòa nhà Symphony, Long Biên, Hà Nội vào lúc 14:00 ngày 27/11/2026. Người phỏng vấn: Anh Trần Quốc Tuấn.', 
   'INTERVIEW', 2, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 10:00:00', TIMESTAMP '2026-11-22 10:00:00'),

  (4, 216, 'Mời phỏng vấn Tech Lead (FPT Software)', 
   'Ban Giám đốc Công nghệ FPT Software trân trọng mời bạn tham dự phỏng vấn vòng cuối vị trí Tech Lead vào lúc 15:30 ngày 28/11/2026 qua Microsoft Teams.', 
   'INTERVIEW', 3, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 11:15:00', TIMESTAMP '2026-11-22 11:15:00'),

  (5, 203, 'Chúc mừng: Hồ sơ ứng tuyển đã được chấp thuận', 
   'Chúc mừng bạn! Hồ sơ ứng tuyển vị trí Fullstack Web Engineer tại Orient Software đã được chấp thuận. Bộ phận nhân sự sẽ liên hệ trực tiếp để gửi Thư mời nhận việc (Offer Letter).', 
   'JOB_STATUS', 4, '/candidate/applications', FALSE, TIMESTAMP '2026-11-21 16:45:00', TIMESTAMP '2026-11-21 16:45:00'),

  (6, 202, 'Nộp hồ sơ ứng tuyển thành công', 
   'Bạn đã nộp hồ sơ thành công cho vị trí Frontend ReactJS Developer tại FPT Software. Vui lòng chờ nhà tuyển dụng phản hồi.', 
   'APPLICATION', 3, '/candidate/applications', TRUE, TIMESTAMP '2026-11-20 10:20:00', TIMESTAMP '2026-11-20 10:20:00'),

  (7, 105, 'Ứng viên mới nộp hồ sơ: Backend Engineer', 
   'Ứng viên Nguyễn Văn An vừa nộp hồ sơ ứng tuyển cho vị trí Backend Engineer (VinShop / VinID). Độ khớp AI: 78%.', 
   'APPLICATION', 2, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-20 15:30:00', TIMESTAMP '2026-11-20 15:30:00'),

  (8, 105, 'Ứng viên mới nộp hồ sơ: Senior Data Engineer', 
   'Ứng viên Phạm Minh Đức vừa nộp hồ sơ ứng tuyển cho vị trí Senior Data Engineer. Độ khớp AI: 88%.', 
   'APPLICATION', 5, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-21 09:00:00', TIMESTAMP '2026-11-21 09:00:00'),

  (9, 105, 'Lịch phỏng vấn đã được xếp thành công', 
   'Đã lên lịch phỏng vấn trực tuyến với ứng viên Nguyễn Văn An cho vị trí Backend Engineer vào lúc 09:30 ngày 26/11/2026 qua Google Meet.', 
   'INTERVIEW', 1, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-22 09:30:00', TIMESTAMP '2026-11-22 09:30:00'),

  (10, 101, 'Ứng viên mới nộp hồ sơ: Tech Lead', 
   'Ứng viên Hoàng Văn Thịnh vừa nộp hồ sơ ứng tuyển vị trí Tech Lead / Solution Architect. Độ khớp AI: 82%.', 
   'APPLICATION', 7, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-21 11:00:00', TIMESTAMP '2026-11-21 11:00:00'),

  (11, 101, 'Lịch phỏng vấn Tech Lead đã được xếp', 
   'Đã lên lịch phỏng vấn kỹ thuật vòng cuối với ứng viên Hoàng Văn Thịnh vào lúc 15:30 ngày 28/11/2026 qua MS Teams.', 
   'INTERVIEW', 3, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-22 11:15:00', TIMESTAMP '2026-11-22 11:15:00'),

  (12, 101, 'Tin tuyển dụng đã được phê duyệt', 
   'Tin tuyển dụng "Senior Java Backend Engineer / Tech Lead" đã được Quản trị viên hệ thống phê duyệt và đăng tải công khai.', 
   'JOB_STATUS', 2, '/recruiter/jobs', TRUE, TIMESTAMP '2026-11-19 08:30:00', TIMESTAMP '2026-11-19 08:30:00'),

  (13, 114, 'Hồ sơ ứng viên được cập nhật trạng thái', 
   'Đơn ứng tuyển của ứng viên Lê Hoàng Long cho vị trí Fullstack Web Engineer đã được đánh dấu chấp thuận (ACCEPTED).', 
   'APPLICATION', 4, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-21 17:00:00', TIMESTAMP '2026-11-21 17:00:00'),

  (14, (SELECT id FROM users WHERE email = 'admin@hirify.vn' LIMIT 1), 'Doanh nghiệp mới hoàn tất đăng ký', 
   'Công ty Cổ phần One Mount Group đã hoàn thiện thông tin xác minh doanh nghiệp và đã được tự động kích hoạt trạng thái APPROVED.', 
   'COMPANY_STATUS', 5, '/admin/companies', TRUE, TIMESTAMP '2026-11-18 10:00:00', TIMESTAMP '2026-11-18 10:00:00'),

  (15, (SELECT id FROM users WHERE email = 'admin@hirify.vn' LIMIT 1), 'Cảnh báo an toàn hệ thống (Security Scanner)', 
   'Hệ thống vừa quét bảo mật và phê duyệt thành công 20 tin tuyển dụng IT. Tất cả nội dung tin đăng đều an toàn (SAFE), không phát hiện rủi ro lừa đảo.', 
   'SYSTEM_ALERT', NULL, '/admin/jobs', FALSE, TIMESTAMP '2026-11-22 08:00:00', TIMESTAMP '2026-11-22 08:00:00')
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  type = EXCLUDED.type,
  reference_id = EXCLUDED.reference_id,
  reference_url = EXCLUDED.reference_url,
  is_read = EXCLUDED.is_read,
  created_at = EXCLUDED.created_at,
  updated_at = EXCLUDED.updated_at;

-- 13b. QUÉT BẢO MẬT CV & THÔNG BÁO ĐỒNG BỘ CHO 14 ĐƠN KIỂM THỬ BỔ SUNG (job_id = 1)
-- Mô phỏng trọn vẹn vòng đời: đăng ký -> đăng nhập -> tải CV (quét an toàn) -> phân tích AI -> nộp đơn -> thông báo
INSERT INTO cv_security_checks (resume_id, risk_level, malicious_score, scan_details, is_auto_blocked, created_at, updated_at)
SELECT r.id, 'SAFE', 0.05, 'CV/Bài đăng an toàn.', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM resumes r
WHERE r.id BETWEEN 1 AND 20
  AND NOT EXISTS (SELECT 1 FROM cv_security_checks c WHERE c.resume_id = r.id);

INSERT INTO notifications (id, user_id, title, content, type, reference_id, reference_url, is_read, created_at, updated_at) VALUES
  (101, 216, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 8, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (102, 215, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 9, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (103, 219, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 10, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (104, 211, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 11, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (105, 206, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 12, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (106, 204, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 13, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (107, 218, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 14, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (108, 209, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 15, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (109, 202, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 16, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (110, 203, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 17, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (111, 210, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 18, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (112, 205, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 19, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (113, 208, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 20, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (114, 214, 'Ứng tuyển thành công', 'Bạn đã nộp hồ sơ thành công cho vị trí Java Backend Developer (Spring Boot / Microservices) tại FPT Software.', 'APPLICATION', 21, '/candidate/applications', FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (115, 101, 'Có ứng viên mới', 'Dương Văn Hùng đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 8, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (116, 101, 'Có ứng viên mới', 'Tạ Thị Mai Anh đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 9, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (117, 101, 'Có ứng viên mới', 'Đoàn Thảo My đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 10, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (118, 101, 'Có ứng viên mới', 'Ngô Văn Khiêm đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 11, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (119, 101, 'Có ứng viên mới', 'Vũ Đình Tuấn đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 12, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (120, 101, 'Có ứng viên mới', 'Phạm Minh Đức đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 13, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (121, 101, 'Có ứng viên mới', 'Đinh Quang Khải đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 14, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (122, 101, 'Có ứng viên mới', 'Nguyễn Hải Nam đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 15, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (123, 101, 'Có ứng viên mới', 'Trần Thị Bích đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 16, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (124, 101, 'Có ứng viên mới', 'Lê Hoàng Long đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 17, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (125, 101, 'Có ứng viên mới', 'Phan Thanh Hương đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 18, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (126, 101, 'Có ứng viên mới', 'Đỗ Thu Thảo đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 19, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (127, 101, 'Có ứng viên mới', 'Bùi Quốc Trọng đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 20, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (128, 101, 'Có ứng viên mới', 'Lương Quốc Huy đã nộp hồ sơ cho vị trí Java Backend Developer (Spring Boot / Microservices).', 'APPLICATION', 21, '/recruiter/applications', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- 14. CẬP NHẬT GIÁ TRỊ AUTO-INCREMENT SEQUENCE CHO TẤT CẢ CÁC BẢNG (AN TOÀN CHO DỮ LIỆU CŨ & MỚI)
-- Đảm bảo khi bất kỳ thành viên nào trong nhóm tạo tài khoản mới, tạo CV, đăng tin hoặc nộp đơn
-- sẽ không bao giờ bị lỗi trùng khóa chính (Primary Key Violation).
DO $$
DECLARE
    tbl text;
    seq text;
BEGIN
    FOR tbl IN
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    LOOP
        BEGIN
            seq := pg_get_serial_sequence(tbl, 'id');
            IF seq IS NOT NULL THEN
                EXECUTE format('SELECT setval(%L, COALESCE((SELECT MAX(id) FROM %I), 1))', seq, tbl);
            END IF;
        EXCEPTION WHEN OTHERS THEN
            -- Bỏ qua nếu bảng không có sequence hoặc không có cột id
        END;
    END LOOP;
END $$;

