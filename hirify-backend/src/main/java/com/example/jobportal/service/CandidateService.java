package com.example.jobportal.service;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.CvProfileReviewRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface CandidateService {

    CandidateProfileResponse getMyProfile(String userEmail);

    CandidateProfileResponse updateMyProfile(
            String userEmail,
            CandidateProfileRequest request
    );

    ResumeResponse createResume(
            String userEmail,
            ResumeRequest request
    );

    ResumeResponse uploadResume(
            String userEmail,
            String title,
            Boolean isDefault,
            MultipartFile file
    );

    List<ResumeResponse> getMyResumes(
            String userEmail
    );

    ResumeResponse updateResume(
            String userEmail,
            Long resumeId,
            ResumeRequest request
    );

    void deleteResume(
            String userEmail,
            Long resumeId
    );

    ResumeFileResponse getResumeFile(String storedFileName, String userEmail);

    List<SkillResponse> getAllSkills();

    CvParsedDataResponse parseResumeById(String userEmail, Long resumeId);

    CvParsedDataResponse getSavedParsedResume(String userEmail, Long resumeId);

    CandidateProfileResponse autoFillProfileFromCv(String userEmail, Long resumeId);

    CandidateProfileResponse applyReviewedCvToProfile(
            String userEmail,
            Long resumeId,
            CvProfileReviewRequest request
    );
}
