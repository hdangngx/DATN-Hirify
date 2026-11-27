package com.example.jobportal.service;

import com.example.jobportal.dto.request.InterviewScheduleRequest;
import com.example.jobportal.dto.response.InterviewResponse;
import com.example.jobportal.entity.InterviewStatus;

import java.util.List;

public interface InterviewService {
    InterviewResponse scheduleInterview(String recruiterEmail, Long companyId, Long applicationId, InterviewScheduleRequest request);
    InterviewResponse getLatestInterviewByApplication(String userEmail, Long applicationId);
    List<InterviewResponse> getCompanyInterviews(String recruiterEmail, Long companyId);
    List<InterviewResponse> getCandidateInterviews(String candidateEmail);
    InterviewResponse updateInterviewStatus(String recruiterEmail, Long companyId, Long interviewId, InterviewStatus newStatus);
}
