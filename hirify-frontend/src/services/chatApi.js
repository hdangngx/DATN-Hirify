import api from './api'

const chatApi = {
  async sendMessage(message, signal) {
    const response = await api.post(
      '/chat/message',
      { message },
      { signal }
    )
    return response.data.data
  },
}

export default chatApi