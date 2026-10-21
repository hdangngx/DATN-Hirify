
import api from './api'

const chatApi = {
  async sendMessage(message) {
    const response = await api.post('/chat/message', { message })
    return response.data.data
  },
}

export default chatApi
