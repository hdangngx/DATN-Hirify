import api from './api'

const chatApi = {
  // Gửi tin nhắn kèm sessionId (nếu là null thì Backend tự tạo phiên mới)
  async sendMessage(message, sessionId = null, signal) {
    const response = await api.post(
      '/chat/message',
      { message, sessionId },
      { signal }
    )
    return response.data.data
  },

  // Lấy danh sách tất cả các phiên trò chuyện
  async getSessions(page = 0, size = 50) {
    const response = await api.get('/chat/sessions', {
      params: { page, size }
    })
    return response.data?.data || response.data
  },

  // Lấy toàn bộ nội dung tin nhắn của một phiên
  async getSessionDetail(id) {
    const response = await api.get(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  },

  // Xóa phiên trò chuyện
  async deleteSession(id) {
    const response = await api.delete(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  }
}

export default chatApi