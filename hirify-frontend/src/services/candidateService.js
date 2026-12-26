import api from './api';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const candidateService = {
  // ==========================================
  // 1. HỒ SƠ CÁ NHÂN (PROFILE)
  // ==========================================
  getProfile: async () => {
    const response = await api.get('/candidate/profile');
    return unwrap(response);
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/candidate/profile', profileData);
    return unwrap(response);
  },

  getAllSkills: async () => {
    const response = await api.get('/candidate/skills');
    return unwrap(response) || [];
  },

  // ==========================================
  // 2. QUẢN LÝ CV (RESUMES)
  // ==========================================
  getMyResumes: async () => {
    const response = await api.get('/candidate/resumes');
    const resumes = unwrap(response);
    if (!Array.isArray(resumes)) throw new Error('Phản hồi danh sách CV không hợp lệ.');
    return resumes;
  },

  uploadResume: async (fileOrFormData, title, isDefault = false) => {
    let formData;
    if (fileOrFormData instanceof FormData) {
      formData = fileOrFormData;
    } else {
      formData = new FormData();
      formData.append('file', fileOrFormData);
      formData.append('title', title);
      formData.append('isDefault', isDefault);
    }

    const response = await api.post('/candidate/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return unwrap(response);
  },

  updateResume: async (id, resumeData) => {
    const response = await api.put(`/candidate/resumes/${id}`, resumeData);
    return unwrap(response);
  },

  deleteResume: async (id) => {
    const response = await api.delete(`/candidate/resumes/${id}`);
    return unwrap(response);
  },

  // AI CV Parsing & Tự động điền Profile
  parseResume: async (resumeId) => {
    const response = await api.post(`/candidate/resumes/${resumeId}/parse`);
    return unwrap(response);
  },

  getSavedParsedResume: async (resumeId) => {
    const response = await api.get(`/candidate/resumes/${resumeId}/parsed-data`);
    return unwrap(response);
  },

  autoFillProfileFromCv: async (resumeId, reviewedData = null) => {
    const response = reviewedData
      ? await api.post(`/candidate/profile/auto-fill-from-cv/${resumeId}`, reviewedData)
      : await api.post(`/candidate/profile/auto-fill-from-cv/${resumeId}`);
    return unwrap(response);
  },

  // ==========================================
  // 3. GỢI Ý VIỆC LÀM AI (RECOMMENDATIONS)
  // ==========================================
  getRecommendedJobs: async (page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get('/candidate/recommendations', { params });
    return unwrap(response);
  },
};

export default candidateService;