package com.example.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "cv_security_checks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CvSecurityCheck extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id", nullable = false)
    private Resume resume;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SecurityRiskLevel riskLevel;

    private Double maliciousScore; // Mức độ độc hại từ Transformer AI (0.0 - 1.0)

    @Column(columnDefinition = "TEXT")
    private String scanDetails; // Chi tiết phát hiện (ví dụ: "Phát hiện Script độc hại / CV giả mạo / Spam Chatbot")

    @Builder.Default
    private Boolean isAutoBlocked = false;
}