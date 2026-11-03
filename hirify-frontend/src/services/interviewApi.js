import api from './api';

const interviewApi = {
  // Recruiter lên lịch phỏng vấn
  scheduleInterview: async (companyId, applicationId, data) => {
    const response = await api.post(
      `/recruiter/companies/${companyId}/applications/${applicationId}/interview`,
      data
    );
    return response.data?.data || response.data;
  },

  // Recruiter lấy danh sách phỏng vấn của công ty
  getCompanyInterviews: async (companyId) => {
    const response = await api.get(`/recruiter/companies/${companyId}/interviews`);
    return response.data?.data || response.data || [];
  },

  // Candidate xem lịch phỏng vấn cá nhân
  getCandidateInterviews: async () => {
    const response = await api.get('/candidate/interviews');
    return response.data?.data || response.data || [];
  },

  // Xem lịch phỏng vấn theo applicationId
  getInterviewByApplication: async (applicationId) => {
    const response = await api.get(`/applications/${applicationId}/interview`);
    return response.data?.data || response.data;
  },

  // Đổi trạng thái phỏng vấn
  updateStatus: async (companyId, interviewId, status) => {
    const response = await api.patch(
      `/recruiter/companies/${companyId}/interviews/${interviewId}/status`,
      null,
      { params: { status } }
    );
    return response.data?.data || response.data;
  },
};

export default interviewApi;