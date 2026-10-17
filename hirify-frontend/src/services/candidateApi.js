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

  async uploadResume({ title, isDefault, file }) {
    const formData = new FormData()
    formData.append('title', title)
    formData.append('isDefault', String(Boolean(isDefault)))
    formData.append('file', file)

    return unwrap(
      await api.post('/candidate/resumes/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }),
    )
  },

  async openResume(fileUrl) {
    const response = await api.get(fileUrl, {
      responseType: 'blob',
    })

    const blobUrl = URL.createObjectURL(response.data)
    window.open(blobUrl, '_blank', 'noopener,noreferrer')

    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 60_000)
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
