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
    public CompanyMembershipResponse createCompany(
            String recruiterEmail,
            CompanyDTO request
    ) {
        User recruiter = getRecruiter(recruiterEmail);

        Company company = Company.builder()
                .name(request.getName())
                .logoUrl(request.getLogoUrl())
                .website(request.getWebsite())
                .address(request.getAddress())
                .description(request.getDescription())
                .companySize(request.getCompanySize())
                .build();

        Company savedCompany =
                companyRepository.save(company);

        CompanyRecruiter membership =
                CompanyRecruiter.builder()
                        .recruiter(recruiter)
                        .company(savedCompany)
                        .role(CompanyRecruiterRole.MAIN_HR)
                        .status(CompanyRecruiterStatus.APPROVED)
                        .build();

        CompanyRecruiter savedMembership =
                companyRecruiterRepository.save(membership);

        return mapToResponse(savedMembership);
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

        if (companyRecruiterRepository
                .existsByRecruiter_IdAndCompany_Id(
                        recruiter.getId(),
                        companyId
                )) {
            throw new BadRequestException(
                    "Bạn đã có yêu cầu hoặc đã thuộc công ty này!"
            );
        }

        CompanyRecruiter membership =
                CompanyRecruiter.builder()
                        .recruiter(recruiter)
                        .company(company)
                        .role(CompanyRecruiterRole.HR)
                        .status(CompanyRecruiterStatus.PENDING)
                        .build();

        return mapJoinRequest(
                companyRecruiterRepository.save(membership)
        );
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

    private CompanyMembershipResponse mapToResponse(
            CompanyRecruiter membership
    ) {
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
}