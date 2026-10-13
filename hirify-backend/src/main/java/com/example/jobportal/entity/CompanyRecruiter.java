package com.example.jobportal.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "company_recruiters",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_company_recruiter",
            columnNames = {"company_id", "recruiter_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_company_recruiters_company",
            columnList = "company_id"
        ),
        @Index(
            name = "idx_company_recruiters_recruiter",
            columnList = "recruiter_id"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(
    callSuper = false,
    exclude = {"recruiter", "company"}
)
@ToString(
    callSuper = false,
    exclude = {"recruiter", "company"}
)
public class CompanyRecruiter extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "recruiter_id",
        nullable = false
    )
    private User recruiter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "company_id",
        nullable = false
    )
    private Company company;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CompanyRecruiterRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CompanyRecruiterStatus status =
            CompanyRecruiterStatus.PENDING;
}