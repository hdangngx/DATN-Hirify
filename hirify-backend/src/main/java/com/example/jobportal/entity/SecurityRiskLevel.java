package com.example.jobportal.entity;

public enum SecurityRiskLevel {
    SAFE,           // An toàn
    SUSPICIOUS,     // Nghi vấn (Chờ Admin duyệt thủ công)
    MALICIOUS       // Mã độc / Spam / Lạm dụng (Tự động từ chối/Khóa)
}