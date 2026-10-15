import api from './api'

const unwrap = (response) => response.data.data

const candidateApi = {
  async getProfile() {
    return unwrap(await api.get('/candidate/profile'))
  },

  async updateProfile(data) {
    return unwrap(await api.put('/candidate/profile', data))
  },

  async getSkills() {
    return unwrap(await api.get('/candidate/skills'))
  },

  async getResumes() {
    return unwrap(await api.get('/candidate/resumes'))
  },

  async createResume(data) {
    return unwrap(await api.post('/candidate/resumes', data))
  },

  async updateResume(id, data) {
    return unwrap(await api.put(`/candidate/resumes/${id}`, data))
  },

  async deleteResume(id) {
    return unwrap(await api.delete(`/candidate/resumes/${id}`))
  },
}

export default candidateApi
