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

  // Xem lịch phỏng vấn theo applicationId
  getInterviewByApplication: async (applicationId) => {
    const response = await api.get(`/applications/${applicationId}/interview`);
    return response.data?.data || response.data;
  },
};

export default interviewApi;