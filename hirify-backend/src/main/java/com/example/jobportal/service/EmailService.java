package com.example.jobportal.service;

public interface EmailService {
    /**
     * Gửi email chứa mã OTP 6 chữ số định dạng HTML/Text tới địa chỉ email người dùng
     *
     * @param toEmail Địa chỉ email người nhận
     * @param otp     Mã OTP 6 chữ số
     */
    void sendOtpEmail(String toEmail, String otp);

    void sendRegistrationOtpEmail(String toEmail, String otp);

    void sendInterviewEmail(String toEmail, String candidateName, String jobTitle, String companyName, 
                        String interviewTime, String locationOrLink, String notes);
}