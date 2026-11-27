package com.example.jobportal.service.impl;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.CompanyJoinRequestResponse;
import com.example.jobportal.dto.response.CompanyMembershipResponse;
import com.example.jobportal.entity.*;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.repository.CompanyRecruiterRepository;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.service.RecruiterCompanyService;
import com.example.jobportal.service.NotificationService;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.ApplicationRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Autowired;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class RecruiterCompanyServiceImpl implements RecruiterCompanyService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final CompanyRecruiterRepository companyRecruiterRepository;
    @Autowired(required = false)
    private JobRepository jobRepository;
    @Autowired(required = false)
    private ApplicationRepository applicationRepository;
    @Autowired(required = false)
    private NotificationService notificationService;

    private User getRecruiter(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Người dùng",
                                "email",
                                email
                        )
                );
    }

    @Override
    @Transactional(readOnly = true)
    public List<CompanyMembershipResponse> getMyCompanies(
            String recruiterEmail
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        return companyRecruiterRepository
                .findByRecruiter_IdAndStatus(
                        recruiter.getId(),
                        CompanyRecruiterStatus.APPROVED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

        @Override
        @Transactional
        public CompanyMembershipResponse createCompany(String recruiterEmail, CompanyDTO request) {
             User recruiter = getRecruiter(recruiterEmail);
    
             Company company = Company.builder()
                    .name(request.getName().trim())
                    .logoUrl(request.getLogoUrl())
                    .website(request.getWebsite())
                    .address(request.getAddress())
                    .description(request.getDescription())
                    .companySize(request.getCompanySize())
                    .status("PENDING") // Luôn gán PENDING khi tạo mới công ty
                    .build();
    
            Company savedCompany = companyRepository.save(company);

            CompanyRecruiter membership = CompanyRecruiter.builder()
                    .recruiter(recruiter)
                    .company(savedCompany)
                    .role(CompanyRecruiterRole.MAIN_HR)
                    .status(CompanyRecruiterStatus.APPROVED)
                    .build();

            CompanyRecruiter savedMembership = companyRecruiterRepository.save(membership);
            return mapToResponse(savedMembership);
        }

        @Override
        @Transactional
        public CompanyMembershipResponse updateCompany(String email, Long companyId, CompanyDTO request) {
                User recruiter = getRecruiter(email);
                requireMainHr(recruiter.getId(), companyId);
                Company company = companyRepository.findById(companyId)
                        .orElseThrow(() -> new ResourceNotFoundException("Công ty", "id", companyId));
                        
                company.setName(request.getName().trim());
                company.setLogoUrl(request.getLogoUrl());
                company.setWebsite(request.getWebsite());
                company.setAddress(request.getAddress());
                company.setDescription(request.getDescription());
                company.setCompanySize(request.getCompanySize());
                company.setStatus("PENDING"); // Đưa công ty về PENDING khi sửa thông tin để chờ Admin duyệt lại
                
                Company updatedCompany = companyRepository.save(company);
                
                CompanyRecruiter membership = companyRecruiterRepository
                        .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                        .orElseThrow(() -> new ResourceNotFoundException("Thành viên công ty không tồn tại"));
                        
                CompanyMembershipResponse response = mapToResponse(membership);
                response.setCompanyStatus(updatedCompany.getStatus()); // Đảm bảo trả về đúng PENDING cho Frontend
                return response;
        }

    @Override
    @Transactional(readOnly = true)
    public List<CompanyJoinRequestResponse> getMembers(String email, Long companyId) {
        User recruiter = getRecruiter(email);
        CompanyRecruiter current = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new UnauthorizedException("Bạn không thuộc công ty này!"));
        if (current.getStatus() != CompanyRecruiterStatus.APPROVED) {
            throw new UnauthorizedException("Bạn chưa được duyệt!");
        }
        return companyRecruiterRepository
                .findByCompany_IdAndStatus(companyId, CompanyRecruiterStatus.APPROVED)
                .stream().map(this::mapJoinRequest).toList();
    }

    @Override
    @Transactional
    public void removeMember(String email, Long companyId, Long membershipId) {
        User recruiter = getRecruiter(email);
        requireMainHr(recruiter.getId(), companyId);
        CompanyRecruiter member = companyRecruiterRepository.findById(membershipId)
                .orElseThrow(() -> new ResourceNotFoundException("Thành viên", "id", membershipId));
        if (!member.getCompany().getId().equals(companyId)
                || member.getStatus() != CompanyRecruiterStatus.APPROVED
                || member.getRole() != CompanyRecruiterRole.HR) {
            throw new BadRequestException("Chỉ có thể xóa HR thường đang hoạt động.");
        }
        companyRecruiterRepository.delete(member);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CompanyDTO> searchCompanies(
            String keyword
    ) {
        String searchKeyword =
                keyword == null ? "" : keyword.trim();

        return companyRepository
                .findTop10ByNameContainingIgnoreCaseOrderByNameAsc(
                        searchKeyword
                )
                .stream()
                .map(this::mapCompanyToDTO)
                .toList();
    }

    @Override
    @Transactional
    public CompanyJoinRequestResponse requestToJoinCompany(
            String recruiterEmail,
            Long companyId
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        Company company = companyRepository
                .findById(companyId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Công ty",
                                "id",
                                companyId
                        )
                );

        var existing = companyRecruiterRepository.findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId);
        if (existing.isPresent()) {
            CompanyRecruiter previous = existing.get();
            if (previous.getStatus() != CompanyRecruiterStatus.REJECTED) {
                throw new BadRequestException("Bạn đã thuộc công ty hoặc đã gửi yêu cầu!");
            }
            previous.setStatus(CompanyRecruiterStatus.PENDING);
            previous.setRole(CompanyRecruiterRole.HR);
            CompanyJoinRequestResponse response = mapJoinRequest(companyRecruiterRepository.save(previous));
            notifyMainHr(company, recruiter);
            return response;
        }

        CompanyRecruiter membership =
                CompanyRecruiter.builder()
                        .recruiter(recruiter)
                        .company(company)
                        .role(CompanyRecruiterRole.HR)
                        .status(CompanyRecruiterStatus.PENDING)
                        .build();

        CompanyJoinRequestResponse response = mapJoinRequest(companyRecruiterRepository.save(membership));
        notifyMainHr(company, recruiter);
        return response;
    }

    private void notifyMainHr(Company company, User requester) {
        if (notificationService == null) {
            return;
        }
        companyRecruiterRepository.findByCompany_IdAndRoleAndStatus(
                        company.getId(), CompanyRecruiterRole.MAIN_HR, CompanyRecruiterStatus.APPROVED)
                .map(CompanyRecruiter::getRecruiter)
                .ifPresent(mainHr -> notificationService.createNotification(mainHr,
                        "Yêu cầu gia nhập công ty",
                        requester.getFullName() + " đã gửi yêu cầu gia nhập " + company.getName(),
                        NotificationType.HR_REQUEST, company.getId(), "/recruiter/company"));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CompanyJoinRequestResponse> getJoinRequests(
            String recruiterEmail,
            Long companyId
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        requireMainHr(
                recruiter.getId(),
                companyId
        );

        return companyRecruiterRepository
                .findByCompany_IdAndStatus(
                        companyId,
                        CompanyRecruiterStatus.PENDING
                )
                .stream()
                .map(this::mapJoinRequest)
                .toList();
    }

    @Override
    @Transactional
    public CompanyJoinRequestResponse approveJoinRequest(
            String recruiterEmail,
            Long companyId,
            Long membershipId
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        requireMainHr(
                recruiter.getId(),
                companyId
        );

        CompanyRecruiter membership =
                getPendingMembership(
                        companyId,
                        membershipId
                );

        membership.setStatus(
                CompanyRecruiterStatus.APPROVED
        );

        membership.setRole(
                CompanyRecruiterRole.HR
        );

        return mapJoinRequest(
                companyRecruiterRepository.save(membership)
        );
    }

    @Override
    @Transactional
    public CompanyJoinRequestResponse rejectJoinRequest(
            String recruiterEmail,
            Long companyId,
            Long membershipId
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        requireMainHr(
                recruiter.getId(),
                companyId
        );

        CompanyRecruiter membership =
                getPendingMembership(
                        companyId,
                        membershipId
                );

        membership.setStatus(
                CompanyRecruiterStatus.REJECTED
        );

        return mapJoinRequest(
                companyRecruiterRepository.save(membership)
        );
    }

    private void requireMainHr(
            Long recruiterId,
            Long companyId
    ) {
        CompanyRecruiter membership =
                companyRecruiterRepository
                        .findByRecruiter_IdAndCompany_Id(
                                recruiterId,
                                companyId
                        )
                        .orElseThrow(() ->
                                new UnauthorizedException(
                                        "Bạn không thuộc công ty này!"
                                )
                        );

        if (membership.getStatus()
                != CompanyRecruiterStatus.APPROVED
                || membership.getRole()
                != CompanyRecruiterRole.MAIN_HR) {
            throw new UnauthorizedException(
                    "Chỉ Main HR mới có quyền thực hiện thao tác này!"
            );
        }
    }

    private CompanyRecruiter getPendingMembership(
            Long companyId,
            Long membershipId
    ) {
        CompanyRecruiter membership =
                companyRecruiterRepository
                        .findById(membershipId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Yêu cầu tham gia",
                                        "id",
                                        membershipId
                                )
                        );

        if (!membership.getCompany()
                .getId()
                .equals(companyId)) {
            throw new BadRequestException(
                    "Yêu cầu này không thuộc công ty!"
            );
        }

        if (membership.getStatus()
                != CompanyRecruiterStatus.PENDING) {
            throw new BadRequestException(
                    "Yêu cầu này đã được xử lý!"
            );
        }

        return membership;
    }

    private CompanyMembershipResponse mapToResponse(CompanyRecruiter membership) {
        Company company = membership.getCompany();
        return CompanyMembershipResponse.builder()
                .membershipId(membership.getId())
                .companyId(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .role(membership.getRole())
                .status(membership.getStatus())
                .companyStatus(company.getStatus() != null ? company.getStatus() : "PENDING") // Trả về đúng trạng thái phê duyệt của Công ty
                .build();
    }

    private CompanyDTO mapCompanyToDTO(
            Company company
    ) {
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

    private CompanyJoinRequestResponse mapJoinRequest(
            CompanyRecruiter membership
    ) {
        User recruiter = membership.getRecruiter();
        Company company = membership.getCompany();

        return CompanyJoinRequestResponse.builder()
                .membershipId(membership.getId())
                .recruiterId(recruiter.getId())
                .recruiterName(recruiter.getFullName())
                .recruiterEmail(recruiter.getEmail())
                .companyId(company.getId())
                .companyName(company.getName())
                .role(membership.getRole())
                .status(membership.getStatus())
                .requestedAt(membership.getCreatedAt())
                .build();
    }

    @Override
    @Transactional
    public void deleteCompany(String recruiterEmail, Long companyId) {
        User recruiter = getRecruiter(recruiterEmail);
        CompanyRecruiter membership = companyRecruiterRepository
                .findByRecruiter_IdAndCompany_Id(recruiter.getId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin thành viên trong công ty"));

        Company company = membership.getCompany();

        if (membership.getRole() == CompanyRecruiterRole.MAIN_HR) {
            if (jobRepository != null) {
                List<Job> companyJobs = jobRepository.findByCompanyId(companyId, Pageable.unpaged()).getContent();
                for (Job job : companyJobs) {
                    if (applicationRepository != null) {
                        applicationRepository.deleteByJobId(job.getId());
                    }
                    job.getSkills().clear();
                    jobRepository.save(job);
                    jobRepository.delete(job);
                }
            }
            companyRecruiterRepository.deleteByCompanyId(companyId);
            companyRepository.delete(company);
        } else {
            companyRecruiterRepository.delete(membership);
        }
    }
}