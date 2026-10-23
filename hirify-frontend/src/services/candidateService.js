import api from './api'

export const candidateService = {
  getProfile: () => api.get('/candidate/profile'),
  updateProfile: (data) => api.put('/candidate/profile', data),
  getMyResumes: () => api.get('/candidate/resumes'),
  uploadResume: (formData) => api.post('/candidate/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteResume: (id) => api.delete(`/candidate/resumes/${id}`),
  
  // Bổ sung hàm API mới
  parseResume: (id) => api.post(`/candidate/resumes/${id}/parse`),
  autoFillProfileFromCv: (resumeId) => api.post(`/candidate/profile/auto-fill-from-cv/${resumeId}`)
}

export default candidateService