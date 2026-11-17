import api from './api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

const chatApi = {
  /**
   * Truyền phát phản hồi thời gian thực qua chuẩn SSE Stream (Server-Sent Events)
   * Giúp chữ bắt đầu xuất hiện trên màn hình sau khoảng 1 giây (hiệu ứng gõ chữ mượt mà)
   */
  async streamMessage({ message, sessionId = null, signal, onMeta, onChunk, onError, onDone }) {
    const token =
      localStorage.getItem('hirify_access_token') ||
      localStorage.getItem('hirify_token') ||
      ''

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    let response
    try {
      response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, sessionId }),
        signal,
      })
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) return
      if (onError) onError(err.message || 'Không thể kết nối tới máy chủ AI.')
      return
    }

    if (!response.ok) {
      let errorDetail = `Lỗi máy chủ (${response.status})`
      try {
        const errJson = await response.json()
        errorDetail = errJson.message || errorDetail
      } catch {
        // Dự phòng khi phản hồi lỗi không phải JSON
      }

      if (response.status === 429) {
        errorDetail =
          'Hệ thống AI đang tạm thời đạt giới hạn lượt gọi (Quota 429). Vui lòng đợi ít phút hoặc thử lại sau.'
      } else if (response.status === 503) {
        errorDetail =
          'Dịch vụ AI của nhà cung cấp đang tạm thời gián đoạn (HTTP 503). Vui lòng thử lại sau.'
      }
      if (onError) onError(errorDetail, response.status)
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let currentEvent = 'message'

    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // Giữ lại phần dở dang ở cuối vào buffer

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) {
            currentEvent = 'message'
            continue
          }
          if (trimmed.startsWith('event:')) {
            currentEvent = trimmed.replace('event:', '').trim()
            continue
          }
          if (trimmed.startsWith('data:')) {
            const rawData = trimmed.replace('data:', '').trim()
            if (!rawData) continue

            // Xử lý dữ liệu theo từng sự kiện SSE
            try {
              const dataObj = JSON.parse(rawData)
              if (currentEvent === 'meta' || (dataObj.sessionId && !dataObj.text && !dataObj.messageId)) {
                if (dataObj.sessionId && onMeta) {
                  onMeta(dataObj.sessionId)
                }
              } else if (currentEvent === 'chunk' || dataObj.text !== undefined) {
                if (dataObj.text && onChunk) {
                  onChunk(dataObj.text)
                }
              } else if (currentEvent === 'error' || (dataObj.code && dataObj.code >= 400)) {
                if (onError) {
                  onError(dataObj.message || 'Lỗi xử lý phản hồi từ AI.', dataObj.code || 500)
                }
                await reader.cancel().catch(() => {})
                return
              } else if (currentEvent === 'done' || (dataObj.sessionId && dataObj.messageId !== undefined)) {
                if (onDone) {
                  onDone(dataObj.sessionId, dataObj.messageId)
                }
                await reader.cancel().catch(() => {})
                return
              }
            } catch {
              // Dự phòng nếu server trả text thô không phải JSON
              if (currentEvent === 'chunk' && onChunk) {
                onChunk(rawData)
              } else if (rawData === '[DONE]' || currentEvent === 'done') {
                if (onDone) onDone()
                await reader.cancel().catch(() => {})
                return
              }
            }
          }
        }
      }
      if (onDone) onDone()
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) {
        return // Người dùng bấm dừng, kết thúc bình thường
      }
      if (onError) onError(err.message || 'Lỗi luồng truyền dữ liệu SSE.')
    } finally {
      reader.releaseLock()
    }
  },

  /**
   * Ghi nhận đánh giá chất lượng phản hồi AI (GOOD / BAD / lý do báo sai)
   */
  async sendFeedback(messageId, feedback, note = '') {
    const response = await api.post(`/chat/messages/${messageId}/feedback`, {
      feedback,
      note: note.trim(),
    })
    return response.data?.data || response.data
  },

  /**
   * Gửi tin nhắn đồng bộ dự phòng
   */
  async sendMessage(message, sessionId = null, signal) {
    const response = await api.post(
      '/chat/message',
      { message, sessionId },
      { signal }
    )
    return response.data?.data || response.data
  },

  /**
   * Lấy danh sách các phiên trò chuyện của người dùng hiện tại
   */
  async getSessions(page = 0, size = 50) {
    const response = await api.get('/chat/sessions', {
      params: { page, size },
    })
    return response.data?.data || response.data
  },

  /**
   * Lấy chi tiết các tin nhắn trong một phiên trò chuyện cụ thể
   */
  async getSessionDetail(id) {
    const response = await api.get(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  },

  /**
   * Xóa vĩnh viễn một phiên trò chuyện
   */
  async deleteSession(id) {
    const response = await api.delete(`/chat/sessions/${id}`)
    return response.data?.data || response.data
  },
}

export default chatApi
