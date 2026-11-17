import api from './api'

const chatApi = {
  /**
   * Gửi tin nhắn và chờ backend hoàn tất continuation trước khi trả về.
   * Giữ callback API cũ để giao diện hiện tại không cần thay đổi.
   */
  async streamMessage({ message, sessionId = null, signal, onMeta, onChunk, onError, onDone }) {
    try {
      const response = await api.post(
        '/chat/message',
        { message, sessionId },
        { signal }
      )
      const data = response.data?.data || response.data

      if (data?.sessionId && onMeta) onMeta(data.sessionId)
      if (data?.reply && onChunk) onChunk(data.reply)
      if (onDone) onDone(data?.sessionId, data?.messageId)
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) return

      const status = err.response?.status
      let errorDetail = err.response?.data?.message || 'Không thể kết nối tới dịch vụ AI.'
      if (status === 429) {
        errorDetail = 'Hệ thống AI đang tạm thời đạt giới hạn lượt gọi. Vui lòng thử lại sau.'
      } else if (status === 503) {
        errorDetail = 'Dịch vụ AI đang tạm thời gián đoạn. Vui lòng thử lại sau.'
      }
      if (onError) onError(errorDetail, status || 500)
    }
  },

  async sendFeedback(messageId, feedback, note = '') {
    const response = await api.post(`/chat/messages/${messageId}/feedback`, {
      feedback,
      note: note.trim(),
    })
    return response.data?.data || response.data
  },

  async sendMessage(message, sessionId = null, signal) {
    const response = await api.post(
      '/chat/message',
      { message, sessionId },
      { signal }
    )
    return response.data?.data || response.data
  },

  async getSessions(page = 0, size = 50) {
    const response = await api.get('/chat/sessions', {
      params: { page, size },
    })
    return response.data?.data || response.data
  },

  async getSessionDetail(id) {
    const response = await api.get(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  },

  async deleteSession(id) {
    const response = await api.delete(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  },
}

export default chatApi
