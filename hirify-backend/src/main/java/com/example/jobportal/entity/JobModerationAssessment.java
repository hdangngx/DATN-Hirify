package com.example.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

@Entity
@Table(name = "job_moderation_assessments", indexes = {
        @Index(name = "idx_job_moderation_current", columnList = "job_id, content_hash, id")
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class JobModerationAssessment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Job job;
    @Column(name = "content_hash", nullable = false, length = 64)
    private String contentHash;
    @Builder.Default
    @Column(name = "policy_version", nullable = false, length = 160)
    private String policyVersion = "legacy";
    @Column(name = "analysis_status", nullable = false, length = 24)
    private String analysisStatus;
    @Column(nullable = false, length = 255)
    private String message;
    @Column(name = "ml_score")
    private Double mlScore;
    @Column(name = "review_priority", length = 16)
    private String reviewPriority;
    @Column(name = "analysis_version", length = 32)
    private String analysisVersion;
    @Column(name = "result_json", columnDefinition = "TEXT")
    private String resultJson;
    // UTC time; explicitly set when the assessment is persisted.
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
