package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.*;
import com.example.jobportal.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class JobServiceImpl implements JobService {

    private final UserRepository userRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final SkillRepository skillRepository;

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));
    }

    private RecruiterInfo getRecruiterProfile(User user) {
        return recruiterProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    Company newCompany = companyRepository.save(Company.builder().name("Công ty mới").build());
                    RecruiterInfo newProfile = RecruiterInfo.builder()
                            .user(user)
                            .company(newCompany)
                            .build();
                    return recruiterProfileRepository.save(newProfile);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public CompanyDTO getMyCompany(String recruiterEmail) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);
        Company company = recruiterInfo.getCompany();
        return mapToCompanyDTO(company);
    }

    @Override
    @Transactional
    public CompanyDTO updateMyCompany(String recruiterEmail, CompanyDTO companyDTO) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);

        Company company = recruiterInfo.getCompany();
        if (company == null) {
            company = new Company();
        }

        company.setName(companyDTO.getName());
        company.setLogoUrl(companyDTO.getLogoUrl());
        company.setWebsite(companyDTO.getWebsite());
        company.setAddress(companyDTO.getAddress());
        company.setDescription(companyDTO.getDescription());
        company.setCompanySize(companyDTO.getCompanySize());

        Company updatedCompany = companyRepository.save(company);
        recruiterInfo.setCompany(updatedCompany);
        recruiterProfileRepository.save(recruiterInfo);

        return mapToCompanyDTO(updatedCompany);
    }

    @Override
    @Transactional
    public JobResponse createJob(String recruiterEmail, JobCreateRequest request) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);
        Company company = recruiterInfo.getCompany();

        if (company == null) {
            throw new BadRequestException("Bạn phải cập nhật thông tin công ty trước khi đăng tin tuyển dụng!");
        }

        Set<Skill> skills = new HashSet<>();
        if (request.getSkillIds() != null && !request.getSkillIds().isEmpty()) {
            skills = new HashSet<>(skillRepository.findAllById(request.getSkillIds()));
        }

        Job job = Job.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .requirements(request.getRequirements())
                .location(request.getLocation())
                .minSalary(request.getMinSalary())
                .maxSalary(request.getMaxSalary())
                .status(JobStatus.PUBLISHED)
                .deadline(request.getDeadline())
                .company(company)
                .skills(skills)
                .build();

        Job savedJob = jobRepository.save(job);
        return mapToJobResponse(savedJob);
    }

    @Override
    @Transactional
    public JobResponse updateJob(String recruiterEmail, Long jobId, JobCreateRequest request) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (!job.getCompany().getId().equals(recruiterInfo.getCompany().getId())) {
            throw new UnauthorizedException("Bạn không có quyền chỉnh sửa bài đăng của công ty khác!");
        }

        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setRequirements(request.getRequirements());
        job.setLocation(request.getLocation());
        job.setMinSalary(request.getMinSalary());
        job.setMaxSalary(request.getMaxSalary());
        job.setDeadline(request.getDeadline());

        if (request.getSkillIds() != null) {
            job.setSkills(new HashSet<>(skillRepository.findAllById(request.getSkillIds())));
        }

        Job updatedJob = jobRepository.save(job);
        return mapToJobResponse(updatedJob);
    }

    @Override
    @Transactional
    public JobResponse closeJob(String recruiterEmail, Long jobId) {
        return changeJobStatus(recruiterEmail, jobId, JobStatus.CLOSED);
    }

    @Override
    @Transactional
    public JobResponse publishJob(String recruiterEmail, Long jobId) {
        return changeJobStatus(recruiterEmail, jobId, JobStatus.PUBLISHED);
    }

    private JobResponse changeJobStatus(String recruiterEmail, Long jobId, JobStatus status) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", jobId));

        if (!job.getCompany().getId().equals(recruiterInfo.getCompany().getId())) {
            throw new UnauthorizedException("Bạn không có quyền cập nhật bài đăng này!");
        }

        job.setStatus(status);
        return mapToJobResponse(jobRepository.save(job));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> getMyJobs(String recruiterEmail, int page, int size) {
        User user = getUserByEmail(recruiterEmail);
        RecruiterInfo recruiterInfo = getRecruiterProfile(user);

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Job> jobs = jobRepository.findByCompanyId(recruiterInfo.getCompany().getId(), pageable);

        return jobs.map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobResponse> filterJobs(JobFilterParams params) {
        Sort sort = params.getSortDir().equalsIgnoreCase("asc")
                ? Sort.by(params.getSortBy()).ascending()
                : Sort.by(params.getSortBy()).descending();

        Pageable pageable = PageRequest.of(params.getPage(), params.getSize(), sort);

        Page<Job> jobs = jobRepository.filterJobs(
                params.getKeyword(),
                params.getLocation(),
                params.getMinSalary(),
                params.getMaxSalary(),
                JobStatus.PUBLISHED,
                pageable
        );

        return jobs.map(this::mapToJobResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public JobResponse getJobById(Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "id", id));
        return mapToJobResponse(job);
    }

    private CompanyDTO mapToCompanyDTO(Company company) {
        if (company == null) return null;
        return CompanyDTO.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .build();
    }

    private JobResponse mapToJobResponse(Job job) {
        Set<SkillResponse> skillResponses = job.getSkills() != null
                ? job.getSkills().stream()
                .map(s -> SkillResponse.builder()
                        .id(s.getId())
                        .name(s.getName())
                        .category(s.getCategory())
                        .build())
                .collect(Collectors.toSet())
                : new HashSet<>();

        return JobResponse.builder()
                .id(job.getId())
                .title(job.getTitle())
                .description(job.getDescription())
                .requirements(job.getRequirements())
                .location(job.getLocation())
                .minSalary(job.getMinSalary())
                .maxSalary(job.getMaxSalary())
                .status(job.getStatus())
                .deadline(job.getDeadline())
                .company(mapToCompanyDTO(job.getCompany()))
                .skills(skillResponses)
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .build();
    }
}
