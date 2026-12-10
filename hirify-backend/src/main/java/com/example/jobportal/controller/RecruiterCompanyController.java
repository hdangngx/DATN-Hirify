package com.example.jobportal.controller;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CompanyJoinRequestResponse;
import com.example.jobportal.dto.response.CompanyMembershipResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.RecruiterCompanyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/recruiter/companies")
@RequiredArgsConstructor
public class RecruiterCompanyController {

    private final RecruiterCompanyService recruiterCompanyService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CompanyMembershipResponse>>> getMyCompanies(
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        List<CompanyMembershipResponse> companies =
                recruiterCompanyService.getMyCompanies(
                        userPrincipal.getUsername()
                );

        return ResponseEntity.ok(
                ApiResponse.success(companies)
        );
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CompanyMembershipResponse>> createCompany(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody CompanyDTO request
    ) {
        CompanyMembershipResponse company =
                recruiterCompanyService.createCompany(
                        userPrincipal.getUsername(),
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        ApiResponse.success(
                                "Tạo công ty thành công",
                                company
                        )
                );
    }

    @PutMapping("/{companyId}")
    public ResponseEntity<ApiResponse<CompanyMembershipResponse>> updateCompany(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long companyId,
            @Valid @RequestBody CompanyDTO request) {
        return ResponseEntity.ok(ApiResponse.success(
                recruiterCompanyService.updateCompany(principal.getUsername(), companyId, request)));
    }

    @GetMapping("/{companyId}/members")
    public ResponseEntity<ApiResponse<List<CompanyJoinRequestResponse>>> getMembers(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long companyId) {
        return ResponseEntity.ok(ApiResponse.success(
                recruiterCompanyService.getMembers(principal.getUsername(), companyId)));
    }

    @DeleteMapping("/{companyId}/members/{membershipId}")
    public ResponseEntity<ApiResponse<Void>> removeMember(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long companyId,
            @PathVariable Long membershipId) {
        recruiterCompanyService.removeMember(principal.getUsername(), companyId, membershipId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa HR khỏi công ty", null));
    }

    @DeleteMapping("/{companyId}")
    public ResponseEntity<ApiResponse<Void>> deleteCompany(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long companyId
    ) {
        recruiterCompanyService.deleteCompany(principal.getUsername(), companyId);
        return ResponseEntity.ok(ApiResponse.success("Xóa công ty thành công", null));
    }

    @DeleteMapping("/{companyId}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveCompany(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long companyId
    ) {
        recruiterCompanyService.leaveCompany(principal.getUsername(), companyId);
        return ResponseEntity.ok(ApiResponse.success("Rời khỏi công ty thành công", null));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<CompanyDTO>>> searchCompanies(
            @RequestParam(defaultValue = "") String keyword
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        recruiterCompanyService.searchCompanies(
                                keyword
                        )
                )
        );
    }

    @PostMapping("/{companyId}/join")
    public ResponseEntity<ApiResponse<CompanyJoinRequestResponse>> joinCompany(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId
    ) {
        CompanyJoinRequestResponse response =
                recruiterCompanyService.requestToJoinCompany(
                        userPrincipal.getUsername(),
                        companyId
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        ApiResponse.success(
                                "Đã gửi yêu cầu tham gia công ty",
                                response
                        )
                );
    }

    @GetMapping("/{companyId}/join-requests")
    public ResponseEntity<ApiResponse<List<CompanyJoinRequestResponse>>> getJoinRequests(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        recruiterCompanyService.getJoinRequests(
                                userPrincipal.getUsername(),
                                companyId
                        )
                )
        );
    }

    @PatchMapping("/{companyId}/join-requests/{membershipId}/approve")
    public ResponseEntity<ApiResponse<CompanyJoinRequestResponse>> approveJoinRequest(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long membershipId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã chấp nhận HR vào công ty",
                        recruiterCompanyService.approveJoinRequest(
                                userPrincipal.getUsername(),
                                companyId,
                                membershipId
                        )
                )
        );
    }

    @PatchMapping("/{companyId}/join-requests/{membershipId}/reject")
    public ResponseEntity<ApiResponse<CompanyJoinRequestResponse>> rejectJoinRequest(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long membershipId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã từ chối yêu cầu tham gia",
                        recruiterCompanyService.rejectJoinRequest(
                                userPrincipal.getUsername(),
                                companyId,
                                membershipId
                        )
                )
        );
    }
}