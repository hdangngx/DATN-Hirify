-- =============================================================================
-- BỔ SUNG DỮ LIỆU LỊCH PHỎNG VẤN (INTERVIEWS SEED SCRIPT)
-- Hệ thống tuyển dụng Hirify - Môi trường PostgreSQL
-- =============================================================================

-- 1. Đảm bảo các đơn ứng tuyển tương ứng tồn tại và có trạng thái INTERVIEW
INSERT INTO applications (id, job_id, candidate_id, cover_letter, resume_url, status) VALUES
  (2, 5, 1, 'Kính gửi HR One Mount, tôi muốn ứng tuyển vị trí Backend Engineer để phát triển các dịch vụ thanh toán bán lẻ.', '/api/v1/resumes/files/candidate-1.pdf', 'INTERVIEW'),
  (5, 40, 4, 'Hồ sơ ứng tuyển vị trí Senior Data Engineer tại One Mount Group.', '/api/v1/resumes/files/candidate-4.pdf', 'INTERVIEW'),
  (7, 2, 16, 'Kính gửi Hội đồng Tuyển dụng FPT Software, tôi ứng tuyển vị trí Tech Lead với hơn 5 năm kinh nghiệm dẫn dắt các dự án kiến trúc phân tán.', '/api/v1/resumes/files/candidate-16.pdf', 'INTERVIEW')
ON CONFLICT (job_id, candidate_id) DO UPDATE SET 
  status = 'INTERVIEW',
  cover_letter = EXCLUDED.cover_letter,
  resume_url = EXCLUDED.resume_url;

-- 2. Thêm chi tiết lịch phỏng vấn cho các ứng viên
INSERT INTO interviews (id, application_id, interview_time, location_or_link, interviewer_name, notes, status, created_at, updated_at) VALUES
  (1, 2, TIMESTAMP '2026-11-26 09:30:00', 
   'https://meet.google.com/hif-omg-interview', 
   'Hội đồng Tuyển dụng Kỹ thuật One Mount (Trưởng phòng Backend & Tech Lead)', 
   'Phỏng vấn kỹ thuật vòng 1: Trao đổi chuyên sâu về Core Java, Spring Boot, RESTful API và tối ưu hóa CSDL MySQL/PostgreSQL. Ứng viên chuẩn bị laptop có kết nối mạng ổn định, camera và micro hoạt động tốt.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

  (2, 5, TIMESTAMP '2026-11-27 14:00:00', 
   'Tầng 12, Tòa nhà Symphony, Đường Chu Huy Mân, Khu đô thị Vinhomes Riverside, Long Biên, Hà Nội', 
   'Anh Trần Quốc Tuấn - Head of Data Platform & Data Engineering', 
   'Phỏng vấn trực tiếp tại văn phòng trụ sở. Vui lòng mang CCCD/CMND để nhận thẻ khách tại quầy lễ tân tầng 1. Nội dung trao đổi: Thiết kế kiến trúc Data Lakehouse, Apache Spark và Airflow.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

  (3, 7, TIMESTAMP '2026-11-28 15:30:00', 
   'https://teams.microsoft.com/l/meetup-join/fptsoftware-techlead-interview', 
   'Ban Giám đốc Công nghệ FPT Software & Project Director', 
   'Phỏng vấn vòng cuối vị trí Tech Lead: Đánh giá năng lực thiết kế High-Level Architecture, kiến trúc phân tán chịu tải cao (High Concurrency), Apache Kafka, Microservices và kỹ năng quản lý đội ngũ kỹ sư.', 
   'SCHEDULED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET
  application_id = EXCLUDED.application_id,
  interview_time = EXCLUDED.interview_time,
  location_or_link = EXCLUDED.location_or_link,
  interviewer_name = EXCLUDED.interviewer_name,
  notes = EXCLUDED.notes,
  status = EXCLUDED.status;

-- 3. Cập nhật chuỗi Sequence tự tăng để không bị xung đột khi tạo mới trên giao diện
SELECT setval(pg_get_serial_sequence('applications', 'id'), coalesce((SELECT MAX(id) FROM applications), 1));
SELECT setval(pg_get_serial_sequence('interviews', 'id'), coalesce((SELECT MAX(id) FROM interviews), 1));
