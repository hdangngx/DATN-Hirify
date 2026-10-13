import api from './api'

const unwrap = (response) => response.data.data

const candidateApi = {
  async getResumes() {
    const response = await api.get('/candidate/resumes')
    return unwrap(response)
  },
}

export default candidateApi