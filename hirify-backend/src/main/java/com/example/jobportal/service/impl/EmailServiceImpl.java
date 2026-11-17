package com.example.jobportal.service.impl;

import com.example.jobportal.service.EmailService;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Override
    @Async
    public void sendOtpEmail(String toEmail, String otp) {
        sendOtpMessage(toEmail, otp, "[Hirify] Mã xác thực OTP đặt lại mật khẩu",
                "khôi phục / đặt lại mật khẩu");
    }

    @Override
    @Async
    public void sendRegistrationOtpEmail(String toEmail, String otp) {
        sendOtpMessage(toEmail, otp, "[Hirify] Mã xác thực đăng ký tài khoản",
                "hoàn tất đăng ký tài khoản");
    }

    private void sendOtpMessage(String toEmail, String otp, String subject, String purpose) {

        // Chuẩn hóa địa chỉ người gửi: nếu biến cấu hình bị rỗng thì bắt buộc dùng fallback hợp lệ
        String validFromEmail = (fromEmail != null && !fromEmail.isBlank()) 
                ? fromEmail.trim() 
                : "no-reply@hirify.vn";

        // Nếu chưa cấu hình mật khẩu SMTP thì không cố gửi qua internet để tránh timeout / lỗi mạng
        if (mailPassword == null || mailPassword.isBlank()) {
            log.warn("[Email Service] Chưa cấu hình mật khẩu SMTP. Không thể gửi mã OTP tới email.");
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            helper.setFrom(validFromEmail);
            helper.setTo(toEmail.trim());
            helper.setSubject(subject);

            String htmlContent = buildOtpEmailTemplate(otp, purpose);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Đã gửi email chứa mã OTP thành công tới: {}", toEmail);
        } catch (MessagingException e) {
            log.error("Lỗi khi gửi email OTP tới {}: {}", toEmail, e.getMessage());
            // Log lỗi để tra cứu, không ngắt quãng tiến trình bằng runtime exception
        } catch (Exception e) {
            log.error("Lỗi hệ thống gửi mail: {}", e.getMessage());
        }
    }

    @Override
    @Async
    public void sendInterviewEmail(String toEmail, String candidateName, String jobTitle, String companyName,
                                String interviewTime, String locationOrLink, String notes) {
        System.out.println("==========================================================");
        System.out.println("[HIRIFY INTERVIEW SERVICE] Gửi thư mời phỏng vấn tới: " + toEmail);
        System.out.println("Vị trí: " + jobTitle + " tại " + companyName + " vào lúc " + interviewTime);
        System.out.println("Địa điểm/Link: " + locationOrLink);
        System.out.println("==========================================================");

        if (mailPassword == null || mailPassword.isBlank()) {
            log.warn("[Email Service] Chưa cấu hình SMTP. Thư mời phỏng vấn đã được in ra console.");
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            helper.setFrom((fromEmail != null && !fromEmail.isBlank()) ? fromEmail.trim() : "no-reply@hirify.vn");
            helper.setTo(toEmail.trim());
            helper.setSubject("[Hirify] Thư mời phỏng vấn vị trí " + jobTitle + " - " + companyName);

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                    <h2 style="color: #059669;">Thư mời tham dự phỏng vấn</h2>
                    <p>Xin chào <strong>%s</strong>,</p>
                    <p>Doanh nghiệp <strong>%s</strong> trân trọng mời bạn tham gia buổi phỏng vấn ứng tuyển vị trí <strong>%s</strong>.</p>
                    <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #059669; margin: 20px 0;">
                        <p style="margin: 5px 0;"><strong>Thời gian:</strong> %s</p>
                        <p style="margin: 5px 0;"><strong>Địa điểm / Đường dẫn:</strong> <a href="%s">%s</a></p>
                        <p style="margin: 5px 0;"><strong>Ghi chú từ NTD:</strong> %s</p>
                    </div>
                    <p>Chúc bạn có một buổi phỏng vấn thành công tốt đẹp!</p>
                    <p style="color: #64748b; font-size: 13px;">Trân trọng,<br>Ban tuyển dụng %s & Nền tảng Hirify</p>
                </div>
                """.formatted(
                    candidateName, companyName, jobTitle, interviewTime, 
                    locationOrLink, locationOrLink, (notes != null && !notes.isBlank() ? notes : "Không có"), companyName
                );

            helper.setText(html, true);
            mailSender.send(message);
            log.info("Đã gửi email mời phỏng vấn thành công tới: {}", toEmail);
        } catch (Exception e) {
            log.error("Lỗi khi gửi email mời phỏng vấn tới {}: {}", toEmail, e.getMessage());
        }
    }

    private String buildOtpEmailTemplate(String otp, String purpose) {
        return """
            <!DOCTYPE html>
            <html lang="vi">
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f6f8; margin: 0; padding: 20px; }
                    .container { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 8px; padding: 30px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
                    .header { text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 15px; }
                    .header h2 { color: #10b981; margin: 0; font-size: 24px; }
                    .content { margin: 25px 0; text-align: center; color: #374151; font-size: 15px; line-height: 1.6; }
                    .otp-box { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #065f46; background: #ecfdf5; border: 1px dashed #10b981; padding: 15px 25px; border-radius: 8px; display: inline-block; margin: 20px 0; }
                    .footer { text-align: center; font-size: 13px; color: #9ca3af; margin-top: 25px; border-top: 1px solid #f3f4f6; padding-top: 15px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>Hirify Job Portal</h2>
                    </div>
                    <div class="content">
                        <p>Xin chào,</p>
                        <p>Bạn đã yêu cầu mã xác thực OTP để %s tại <strong>Hirify</strong>.</p>
                        <div class="otp-box">%s</div>
                        <p>Mã OTP này có hiệu lực trong vòng <strong>3 phút</strong>. Vui lòng không tiết lộ mã này cho bất kỳ ai để bảo vệ tài khoản.</p>
                    </div>
                    <div class="footer">
                        <p>Trân trọng,<br>Đội ngũ phát triển Nền tảng Tuyển dụng Hirify</p>
                    </div>
                </div>
            </body>
            </html>
            """.formatted(purpose, otp);
    }
}