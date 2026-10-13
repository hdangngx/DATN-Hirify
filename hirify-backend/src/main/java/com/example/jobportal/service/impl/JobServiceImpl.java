package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.CompanyRecruiter;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.Skill;
import com.example.jobportal.entity.User;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SkillRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class JobServiceImpl implements JobService {

    private static final BigDecimal DEFAULT_MIN_SALARY = BigDecimal.ZERO;

    private static final BigDecimal DEFAULT_MAX_SALARY =
            new BigDecimal("999999999999999");

    private final UserRepository userRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    private final JobRepository jobRepository;
    private final SkillRepository skillRepository;

    private User getUserByEmail(String email) {
        return userRepository
                .findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Người dùng",
                                "email",
                                email
                        )
                );
    }

    private CompanyRecruiter requireCompanyMembership(
            String recruiterEmail,
            Long companyId
    ) {
        User recruiter = getUserByEmail(recruiterEmail);

        CompanyRecruiter membership =
                companyRecruiterRepository
                        .findByRecruiter_IdAndCompany_Id(
                                recruiter.getId(),
                                companyId
                        )
                        .orElseThrow(() ->
                                new UnauthorizedException(
                                        "Bạn không thuộc công ty này!"
                                )
                        );

        if (membership.getStatus()
                != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException(
                    "Bạn chưa được cấp quyền quản lý công ty này!"
            );
        }

        return membership;
    }

    private Job requireCompanyJob(
            Long companyId,
            Long jobId
    ) {
        Job job = jobRepository
                .findById(jobId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Job",
                                "id",
                                jobId
                        )
                );

        if (job.getCompany() == null
                || !job.getCompany()
                .getId()
                .equals(companyId)) {
            throw new UnauthorizedException(
                    "Tin tuyển dụng không thuộc công ty này!"
            );
        }

        return job;
    }

    @Override
    @Transactional
    public JobResponse createJob(
            String recruiterEmail,
            Long companyId,
            JobCreateRequest request
    ) {
        CompanyRecruiter membership =
                requireCompanyMembership(
                        recruiterEmail,
                        companyId
                );

        Company company =
                membership.getCompany();

        Set<Skill> skills =
                resolveSkills(
                        request.getSkillIds()
                );

        Job job = Job.builder()
                .title(request.getTitle())
                .description(
                        request.getDescription()
                )
                .requirements(
                        request.getRequirements()
                )
                .location(
                        request.getLocation()
                )
                .minSalary(
                        request.getMinSalary()
                )
                .maxSalary(
                        request.getMaxSalary()
                )
                .deadline(
                        request.getDeadline()
                )
                .status(
                        JobStatus.PUBLISHED
                )
                .company(company)
                .skills(skills)
                .build();

        Job savedJob =
                jobRepository.save(job);

        return mapToJobResponse(savedJob);
    }

    @Override
    @Transactional
    public JobResponse updateJob(
            String recruiterEmail,
            Long companyId,
            Long jobId,
            JobCreateRequest request
    ) {
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        Job job =
                requireCompanyJob(
                        companyId,
                        jobId
                );

        job.setTitle(
                request.getTitle()
        );

        job.setDescription(
                request.getDescription()
        );

        job.setRequirements(
                request.getRequirements()
        );

        job.setLocation(
                request.getLocation()
        );

        job.setMinSalary(
                request.getMinSalary()
        );

        job.setMaxSalary(
                request.getMaxSalary()
        );

        job.setDeadline(
                request.getDeadline()
        );

        if (request.getSkillIds()
                != null) {
            job.setSkills(
                    resolveSkills(
                            request.getSkillIds()
                    )
            );
        }

        Job updatedJob =
                jobRepository.save(job);

        return mapToJobResponse(
                updatedJob
        );
    }

    @Override
    @Transactional
    public JobResponse closeJob(
            String recruiterEmail,
            Long companyId,
            Long jobId
    ) {
        return changeJobStatus(
                recruiterEmail,
                companyId,
                jobId,
                JobStatus.CLOSED
        );
    }

    @Override
    @Transactional
    public JobResponse publishJob(
            String recruiterEmail,
            Long companyId,
            Long jobId
    ) {
        return changeJobStatus(
                recruiterEmail,
                companyId,
                jobId,
                JobStatus.PUBLISHED
        );
    }

    private JobResponse changeJobStatus(
            String recruiterEmail,
            Long companyId,
            Long jobId,
            JobStatus status
    ) {
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        Job job =
                requireCompanyJob(
                        companyId,
                        jobId
                );

        job.setStatus(status);

        Job updatedJob =
                jobRepository.save(job);

        return mapToJobResponse(
                updatedJob
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getCompanyJobs(
            String recruiterEmail,
            Long companyId,
            int page,
            int size
    ) {
        requireCompanyMembership(
                recruiterEmail,
                companyId
        );

        Pageable pageable =
                PageRequest.of(
                        page,
                        size,
                        Sort.by(
                                "createdAt"
                        ).descending()
                );

        return jobRepository
                .findByCompanyId(
                        companyId,
                        pageable
                )
                .map(
                        this::mapToJobResponse
                );
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> filterJobs(
            JobFilterParams params
    ) {
        String keyword =
                normalizeText(
                        params.getKeyword()
                );

        String location =
                normalizeText(
                        params.getLocation()
                );

        BigDecimal minSalary =
                params.getMinSalary()
                        != null
                        ? params.getMinSalary()
                        : DEFAULT_MIN_SALARY;

        BigDecimal maxSalary =
                params.getMaxSalary()
                        != null
                        ? params.getMaxSalary()
                        : DEFAULT_MAX_SALARY;

        int page =
                params.getPage()
                        == null
                        || params.getPage() < 0
                        ? 0
                        : params.getPage();

        int size =
                params.getSize()
                        == null
                        || params.getSize() <= 0
                        ? 10
                        : params.getSize();

        String sortBy =
                normalizeSortBy(
                        params.getSortBy()
                );

        Sort.Direction direction =
                "asc".equalsIgnoreCase(
                        params.getSortDir()
                )
                        ? Sort.Direction.ASC
                        : Sort.Direction.DESC;

        Pageable pageable =
                PageRequest.of(
                        page,
                        size,
                        Sort.by(
                                direction,
                                sortBy
                        )
                );

        Page<Job> jobs =
                jobRepository.filterJobs(
                        keyword,
                        location,
                        minSalary,
                        maxSalary,
                        JobStatus.PUBLISHED,
                        pageable
                );

        return jobs.map(
                this::mapToJobResponse
        );
    }

    @Override
    @Transactional(readOnly = true)
    public JobResponse getJobById(
            Long id
    ) {
        Job job =
                jobRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Job",
                                        "id",
                                        id
                                )
                        );

        return mapToJobResponse(job);
    }

    private Set<Skill> resolveSkills(
            Set<Long> skillIds
    ) {
        if (skillIds == null
                || skillIds.isEmpty()) {
            return new HashSet<>();
        }

        return new HashSet<>(
                skillRepository.findAllById(
                        skillIds
                )
        );
    }

    private String normalizeText(
            String value
    ) {
        return value == null
                ? ""
                : value.trim();
    }

    private String normalizeSortBy(
            String sortBy
    ) {
        if (sortBy == null
                || sortBy.isBlank()) {
            return "createdAt";
        }

        return switch (sortBy) {
            case "createdAt",
                 "updatedAt",
                 "title",
                 "minSalary",
                 "maxSalary",
                 "deadline" -> sortBy;

            default -> "createdAt";
        };
    }

    private CompanyDTO mapToCompanyDTO(
            Company company
    ) {
        if (company == null) {
            return null;
        }

        return CompanyDTO.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(
                        company.getLogoUrl()
                )
                .website(
                        company.getWebsite()
                )
                .address(
                        company.getAddress()
                )
                .description(
                        company.getDescription()
                )
                .companySize(
                        company.getCompanySize()
                )
                .build();
    }

    private JobResponse mapToJobResponse(
            Job job
    ) {
        Set<SkillResponse> skills =
                job.getSkills() == null
                        ? new HashSet<>()
                        : job.getSkills()
                        .stream()
                        .map(skill ->
                                SkillResponse
                                        .builder()
                                        .id(
                                                skill.getId()
                                        )
                                        .name(
                                                skill.getName()
                                        )
                                        .category(
                                                skill.getCategory()
                                        )
                                        .build()
                        )
                        .collect(
                                Collectors.toSet()
                        );

        return JobResponse.builder()
                .id(job.getId())
                .title(
                        job.getTitle()
                )
                .description(
                        job.getDescription()
                )
                .requirements(
                        job.getRequirements()
                )
                .location(
                        job.getLocation()
                )
                .minSalary(
                        job.getMinSalary()
                )
                .maxSalary(
                        job.getMaxSalary()
                )
                .status(
                        job.getStatus()
                )
                .deadline(
                        job.getDeadline()
                )
                .company(
                        mapToCompanyDTO(
                                job.getCompany()
                        )
                )
                .skills(skills)
                .createdAt(
                        job.getCreatedAt()
                )
                .updatedAt(
                        job.getUpdatedAt()
                )
                .build();
    }
}