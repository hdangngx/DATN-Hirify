-- =============================================================================
-- BỔ SUNG DỮ LIỆU THÔNG BÁO (NOTIFICATIONS SEED SCRIPT)
-- Hệ thống tuyển dụng Hirify - Môi trường PostgreSQL
-- =============================================================================
-- Quy tắc cấp phát thông báo:
-- 1. Chỉ gửi thông báo đích danh tới người liên quan trực tiếp đến sự kiện.
-- 2. Không phát tán thông báo vô tội vạ cho toàn bộ tài khoản.
-- 3. Hỗ trợ đầy đủ 3 nhóm đối tượng: Ứng viên (CANDIDATE), Nhà tuyển dụng (RECRUITER) và Quản trị viên (ADMIN).
-- =============================================================================

INSERT INTO notifications (id, user_id, title, content, type, reference_id, reference_url, is_read, created_at, updated_at) VALUES
  -- ---------------------------------------------------------------------------
  -- 1. ỨNG VIÊN (CANDIDATE): Nhận thông báo mời phỏng vấn & cập nhật hồ sơ
  -- ---------------------------------------------------------------------------
  -- Ứng viên Nguyễn Văn An (user_id = 201): Có lịch phỏng vấn One Mount và trạng thái hồ sơ FPT Software
  (1, 201, 'Mời phỏng vấn: Backend Engineer (One Mount Group)', 
   'Bạn được mời tham gia phỏng vấn kỹ thuật cho vị trí Backend Engineer vào lúc 09:30 ngày 26/11/2026 qua Google Meet. Vui lòng kiểm tra chi tiết và chuẩn bị đường truyền kết nối.', 
   'INTERVIEW', 1, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 09:30:00', TIMESTAMP '2026-11-22 09:30:00'),

  (2, 201, 'Hồ sơ ứng tuyển đang được xem xét', 
   'Hồ sơ của bạn cho vị trí Java Backend Developer tại FPT Software đã được nhà tuyển dụng tiếp nhận và chuyển sang trạng thái Đang xem xét.', 
   'JOB_STATUS', 1, '/candidate/applications', TRUE, TIMESTAMP '2026-11-21 14:15:00', TIMESTAMP '2026-11-21 14:15:00'),

  -- Ứng viên Phạm Minh Đức (user_id = 204): Có lịch phỏng vấn trực tiếp One Mount
  (3, 204, 'Mời phỏng vấn trực tiếp: Senior Data Engineer (One Mount)', 
   'Bạn được mời tham dự buổi phỏng vấn trực tiếp tại Tầng 12, Tòa nhà Symphony, Long Biên, Hà Nội vào lúc 14:00 ngày 27/11/2026. Người phỏng vấn: Anh Trần Quốc Tuấn.', 
   'INTERVIEW', 2, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 10:00:00', TIMESTAMP '2026-11-22 10:00:00'),

  -- Ứng viên Hoàng Văn Thịnh (user_id = 216): Có lịch phỏng vấn Tech Lead tại FPT Software
  (4, 216, 'Mời phỏng vấn Tech Lead (FPT Software)', 
   'Ban Giám đốc Công nghệ FPT Software trân trọng mời bạn tham dự phỏng vấn vòng cuối vị trí Tech Lead vào lúc 15:30 ngày 28/11/2026 qua Microsoft Teams.', 
   'INTERVIEW', 3, '/candidate/applications', FALSE, TIMESTAMP '2026-11-22 11:15:00', TIMESTAMP '2026-11-22 11:15:00'),

  -- Ứng viên Lê Hoàng Long (user_id = 203): Nhận thông báo trúng tuyển (ACCEPTED) tại Orient Software
  (5, 203, 'Chúc mừng: Hồ sơ ứng tuyển đã được chấp thuận', 
   'Chúc mừng bạn! Hồ sơ ứng tuyển vị trí Fullstack Web Engineer tại Orient Software đã được chấp thuận. Bộ phận nhân sự sẽ liên hệ trực tiếp để gửi Thư mời nhận việc (Offer Letter).', 
   'JOB_STATUS', 4, '/candidate/applications', FALSE, TIMESTAMP '2026-11-21 16:45:00', TIMESTAMP '2026-11-21 16:45:00'),

  -- Ứng viên Trần Thị Bích (user_id = 202): Nộp hồ sơ thành công vào FPT Software
  (6, 202, 'Nộp hồ sơ ứng tuyển thành công', 
   'Bạn đã nộp hồ sơ thành công cho vị trí Frontend ReactJS Developer tại FPT Software. Vui lòng chờ nhà tuyển dụng phản hồi.', 
   'APPLICATION', 3, '/candidate/applications', TRUE, TIMESTAMP '2026-11-20 10:20:00', TIMESTAMP '2026-11-20 10:20:00'),

  -- ---------------------------------------------------------------------------
  -- 2. NHÀ TUYỂN DỤNG (RECRUITER): Nhận thông báo có ứng viên mới, lịch phỏng vấn và duyệt tin
  -- ---------------------------------------------------------------------------
  -- HR One Mount Group (user_id = 105)
  (7, 105, 'Ứng viên mới nộp hồ sơ: Backend Engineer', 
   'Ứng viên Nguyễn Văn An vừa nộp hồ sơ ứng tuyển cho vị trí Backend Engineer (VinShop / VinID). Độ khớp AI: 78%.', 
   'APPLICATION', 2, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-20 15:30:00', TIMESTAMP '2026-11-20 15:30:00'),

  (8, 105, 'Ứng viên mới nộp hồ sơ: Senior Data Engineer', 
   'Ứng viên Phạm Minh Đức vừa nộp hồ sơ ứng tuyển cho vị trí Senior Data Engineer. Độ khớp AI: 88%.', 
   'APPLICATION', 5, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-21 09:00:00', TIMESTAMP '2026-11-21 09:00:00'),

  (9, 105, 'Lịch phỏng vấn đã được xếp thành công', 
   'Đã lên lịch phỏng vấn trực tuyến với ứng viên Nguyễn Văn An cho vị trí Backend Engineer vào lúc 09:30 ngày 26/11/2026 qua Google Meet.', 
   'INTERVIEW', 1, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-22 09:30:00', TIMESTAMP '2026-11-22 09:30:00'),

  -- HR FPT Software (user_id = 101)
  (10, 101, 'Ứng viên mới nộp hồ sơ: Tech Lead', 
   'Ứng viên Hoàng Văn Thịnh vừa nộp hồ sơ ứng tuyển vị trí Tech Lead / Solution Architect. Độ khớp AI: 82%.', 
   'APPLICATION', 7, '/recruiter/applications', TRUE, TIMESTAMP '2026-11-21 11:00:00', TIMESTAMP '2026-11-21 11:00:00'),

  (11, 101, 'Lịch phỏng vấn Tech Lead đã được xếp', 
   'Đã lên lịch phỏng vấn kỹ thuật vòng cuối với ứng viên Hoàng Văn Thịnh vào lúc 15:30 ngày 28/11/2026 qua MS Teams.', 
   'INTERVIEW', 3, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-22 11:15:00', TIMESTAMP '2026-11-22 11:15:00'),

  (12, 101, 'Tin tuyển dụng đã được phê duyệt', 
   'Tin tuyển dụng "Senior Java Backend Engineer / Tech Lead" đã được Quản trị viên hệ thống phê duyệt và đăng tải công khai.', 
   'JOB_STATUS', 2, '/recruiter/jobs', TRUE, TIMESTAMP '2026-11-19 08:30:00', TIMESTAMP '2026-11-19 08:30:00'),

  -- HR Orient Software (user_id = 114)
  (13, 114, 'Hồ sơ ứng viên được cập nhật trạng thái', 
   'Đơn ứng tuyển của ứng viên Lê Hoàng Long cho vị trí Fullstack Web Engineer đã được đánh dấu chấp thuận (ACCEPTED).', 
   'APPLICATION', 4, '/recruiter/applications', FALSE, TIMESTAMP '2026-11-21 17:00:00', TIMESTAMP '2026-11-21 17:00:00'),

  -- ---------------------------------------------------------------------------
  -- 3. QUẢN TRỊ VIÊN HỆ THỐNG (ADMIN): Nhận thông báo kiểm duyệt doanh nghiệp & bảo mật
  -- ---------------------------------------------------------------------------
  (14, 1, 'Doanh nghiệp mới hoàn tất đăng ký', 
   'Công ty Cổ phần One Mount Group đã hoàn thiện thông tin xác minh doanh nghiệp và đã được tự động kích hoạt trạng thái APPROVED.', 
   'COMPANY_STATUS', 5, '/admin/companies', TRUE, TIMESTAMP '2026-11-18 10:00:00', TIMESTAMP '2026-11-18 10:00:00'),

  (15, 1, 'Cảnh báo an toàn hệ thống (Security Scanner)', 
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

-- Cập nhật chuỗi Sequence tự tăng để không bị xung đột khi tạo mới thông báo
SELECT setval(pg_get_serial_sequence('notifications', 'id'), coalesce((SELECT MAX(id) FROM notifications), 1));
