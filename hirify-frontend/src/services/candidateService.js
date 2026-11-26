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
  createResume: async (resumeData) => {
    const response = await api.post('/candidate/resumes', resumeData);
    return unwrap(response);
  },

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

  // Xem / Tải file PDF CV qua Base64 (tránh IDM hoặc lỗi binary stream trên Windows)
  viewResumePdf: async (storedFileName) => {
    if (!storedFileName) throw new Error('CV chưa có tên tệp định danh.');
    let cleanFileName = '';
    try {
      const url = new URL(storedFileName, window.location.origin);
      cleanFileName = url.pathname.split('/').filter(Boolean).pop() || '';
    } catch {
      cleanFileName = String(storedFileName).split('/').filter(Boolean).pop() || '';
    }
    if (!cleanFileName.toLowerCase().endsWith('.pdf') && !cleanFileName.includes('.')) {
      cleanFileName = `${cleanFileName}.pdf`;
    }
    const response = await api.get(`/resumes/files/${cleanFileName}`, {
      params: { base64: true },
    });
    const data = unwrap(response);

    if (data?.base64) {
      const binaryString = atob(data.base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.contentType || 'application/pdf' });
      return URL.createObjectURL(blob);
    }
    throw new Error('Không thể tạo luồng xem trước tệp CV.');
  },

  getResumeFileUrl: (storedFileName) => {
    const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
    const cleanName = storedFileName.replace(/^\/api\/v1\/resumes\/files\//, '').replace(/^\/resumes\/files\//, '');
    return `${baseURL}/resumes/files/${cleanName}`;
  },

  // AI CV Parsing & Tự động điền Profile
  parseResume: async (resumeId) => {
    const response = await api.post(`/candidate/resumes/${resumeId}/parse`);
    return unwrap(response);
  },

  autoFillProfileFromCv: async (resumeId) => {
    const response = await api.post(`/candidate/profile/auto-fill-from-cv/${resumeId}`);
    return unwrap(response);
  },

  // ==========================================
  // 3. ỨNG TUYỂN (APPLICATIONS)
  // ==========================================
  applyJob: async ({ jobId, resumeId, coverLetter = '' }) => {
    const response = await api.post('/applications/apply', {
      jobId,
      resumeId,
      coverLetter: coverLetter ? coverLetter.trim() : null,
    });
    return unwrap(response);
  },

  getMyApplications: async (page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get('/applications/my-applications', { params });
    return unwrap(response);
  },

  // ==========================================
  // 4. GỢI Ý VIỆC LÀM AI (RECOMMENDATIONS)
  // ==========================================
  getRecommendedJobs: async (page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get('/candidate/recommendations', { params });
    return unwrap(response);
  },

  getJobMatchDetail: async (jobId) => {
    const response = await api.get(`/candidate/recommendations/jobs/${jobId}`);
    return unwrap(response);
  },


};

export default candidateService;