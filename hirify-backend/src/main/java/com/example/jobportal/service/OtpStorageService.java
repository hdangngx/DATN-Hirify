package com.example.jobportal.service;

public interface OtpStorageService {

    /**
     * Lưu trữ mã OTP theo Email (TTL 3 phút), đồng thời áp dụng cooldown gửi lại.
     */
    void saveOtp(String email, String otp);

    /**
     * Kiểm tra mã OTP theo Email, đếm số lần nhập sai (tối đa 5 lần)
     */
    boolean verifyOtp(String email, String otp);

    /**
     * BỔ SUNG: Lưu trữ resetSessionToken gắn với email người dùng
     */
    void saveResetToken(String token, String email);

    /**
     * BỔ SUNG: Lấy email người dùng từ resetSessionToken
     */
    String getEmailByResetToken(String token);

    /**
     * BỔ SUNG: Hủy/Xóa resetSessionToken sau khi đổi mật khẩu thành công
     */
    void clearResetToken(String token);

    /**
     * Tạo và lưu trữ resetSessionToken ngẫu nhiên (UUID) có hiệu lực ngắn hạn
     */
    String generateAndSaveResetToken(String email);

    /**
     * Kiểm tra tính hợp lệ của resetSessionToken theo Email
     */
    boolean validateResetToken(String email, String token);

    /**
     * Hủy resetSessionToken theo Email
     */
    void invalidateResetToken(String email);

    /**
     * Lấy số lần đã nhập sai mã OTP hiện tại
     */
    int getFailedAttempts(String email);

    /**
     * Xóa toàn bộ OTP và đếm số lần thử của Email
     */
    void clearOtp(String email);

    void savePendingRegistration(
            String email,
            String encodedPassword,
            String fullName,
            String roleName
    );

    PendingRegistration getPendingRegistration(String email);

    void clearPendingRegistration(String email);
}