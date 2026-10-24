import api from './api'

const candidateApi = {
  // 1. Hồ sơ cá nhân (Candidate Profile)
  getProfile: async () => {
    const response = await api.get('/candidate/profile')
    return response.data?.data
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/candidate/profile', profileData)
    return response.data?.data
  },

  // 2. Danh sách CV (Resumes)
  getResumes: async () => {
    const response = await api.get('/candidate/resumes')
    return response.data?.data
  },

  // Bổ sung getMyResumes để tương thích đồng thời cả CV.jsx và JobDetail.jsx
  getMyResumes: async () => {
    const response = await api.get('/candidate/resumes')
    return response.data?.data
  },

  createResume: async (resumeData) => {
    const response = await api.post('/candidate/resumes', resumeData)
    return response.data?.data
  },

  uploadResume: async (formData) => {
    const response = await api.post('/candidate/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data?.data
  },

  updateResume: async (id, resumeData) => {
    const response = await api.put(`/candidate/resumes/${id}`, resumeData)
    return response.data?.data
  },

  deleteResume: async (id) => {
    const response = await api.delete(`/candidate/resumes/${id}`)
    return response.data?.data
  },

  // Bổ sung API phân tích CV bằng AI cho CV.jsx
  parseResume: async (id) => {
    const response = await api.post(`/candidate/resumes/${id}/parse`)
    return response.data?.data
  },

  // Bổ sung API tự động điền hồ sơ cá nhân từ CV cho CV.jsx
  autofillProfileFromCv: async (resumeId) => {
    const response = await api.post(`/candidate/profile/auto-fill-from-cv/${resumeId}`)
    return response.data?.data
  },

  // 3. Danh sách Kỹ năng hệ thống
  getSkills: async () => {
    const response = await api.get('/candidate/skills')
    return response.data?.data
  },
}

export default candidateApi