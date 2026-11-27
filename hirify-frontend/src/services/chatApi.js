import api from './api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('hirify_refresh_token')
  if (!refreshToken) return null

  const refreshEndpoint = API_BASE_URL.endsWith('/v1')
    ? `${API_BASE_URL}/auth/refresh`
    : `${API_BASE_URL}/v1/auth/refresh`

  const res = await fetch(refreshEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
  if (!res.ok) return null

  const resData = await res.json()
  const newAccessToken = resData?.accessToken || resData?.data?.accessToken
  const newRefreshToken = resData?.refreshToken || resData?.data?.refreshToken
  if (!newAccessToken) return null

  localStorage.setItem('hirify_access_token', newAccessToken)
  localStorage.setItem('hirify_token', newAccessToken)
  if (newRefreshToken) {
    localStorage.setItem('hirify_refresh_token', newRefreshToken)
  }
  return newAccessToken
}

const chatApi = {
  /**
   * Truyền phát phản hồi thời gian thực qua chuẩn SSE Stream (Server-Sent Events)
   * Có cơ chế refresh token khi 401, flush buffer cuối và phát hiện ngắt luồng giữa chừng.
   */
  async streamMessage({ message, sessionId = null, signal, onMeta, onChunk, onError, onDone }) {
    const buildHeaders = (jwtToken) => {
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      }
      if (jwtToken) {
        headers.Authorization = `Bearer ${jwtToken}`
      }
      return headers
    }

    const token =
      localStorage.getItem('hirify_access_token') ||
      localStorage.getItem('hirify_token') ||
      ''

    let response
    try {
      response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: buildHeaders(token),
        body: JSON.stringify({ message, sessionId }),
        signal,
      })

      if (response.status === 401 && !signal?.aborted) {
        const refreshed = await refreshAccessToken().catch(() => null)
        if (refreshed) {
          response = await fetch(`${API_BASE_URL}/chat/stream`, {
            method: 'POST',
            headers: buildHeaders(refreshed),
            body: JSON.stringify({ message, sessionId }),
            signal,
          })
        }
      }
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

    if (!response.body) {
      if (onError) onError('Trình duyệt không hỗ trợ đọc luồng phản hồi SSE.')
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let currentEvent = 'message'
    let receivedDoneEvent = false
    let receivedErrorEvent = false
    let receivedChunk = false

    const processLine = async (line) => {
      const trimmed = line.trim()
      if (!trimmed) {
        currentEvent = 'message'
        return 'continue'
      }
      if (trimmed.startsWith('event:')) {
        currentEvent = trimmed.slice(6).trim()
        return 'continue'
      }
      if (trimmed.startsWith('data:')) {
        const rawData = trimmed.slice(5).trim()
        if (!rawData) return 'continue'

        try {
          const dataObj = JSON.parse(rawData)
          if (currentEvent === 'meta' || (dataObj.sessionId && !dataObj.text && dataObj.messageId === undefined)) {
            if (dataObj.sessionId && onMeta) {
              onMeta(dataObj.sessionId)
            }
          } else if (currentEvent === 'chunk' || dataObj.text !== undefined) {
            if (dataObj.text && onChunk) {
              receivedChunk = true
              onChunk(dataObj.text)
            }
          } else if (currentEvent === 'error' || (dataObj.code && dataObj.code >= 400)) {
            receivedErrorEvent = true
            if (onError) {
              onError(dataObj.message || 'Lỗi xử lý phản hồi từ AI.', dataObj.code || 500)
            }
            return 'stop'
          } else if (currentEvent === 'done' || (dataObj.sessionId && dataObj.messageId !== undefined)) {
            receivedDoneEvent = true
            if (onDone) {
              onDone(dataObj.sessionId, dataObj.messageId)
            }
            return 'stop'
          }
        } catch {
          if (currentEvent === 'chunk' && onChunk) {
            receivedChunk = true
            onChunk(rawData)
          } else if (rawData === '[DONE]' || currentEvent === 'done') {
            receivedDoneEvent = true
            if (onDone) onDone()
            return 'stop'
          }
        }
      }
      return 'continue'
    }

    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() || ''

        for (const line of lines) {
          const action = await processLine(line)
          if (action === 'stop') {
            await reader.cancel().catch(() => {})
            return
          }
        }
      }

      // Xử lý nốt phần còn lại sau khi decoder flush
      buffer += decoder.decode()
      if (buffer.trim()) {
        for (const tailLine of buffer.split(/\r?\n/)) {
          const action = await processLine(tailLine)
          if (action === 'stop') {
            return
          }
        }
      }

      if (!receivedDoneEvent && !receivedErrorEvent) {
        if (onError) {
          onError(
            receivedChunk
              ? 'Kết nối luồng phản hồi AI bị ngắt đột ngột trước khi hoàn tất.'
              : 'Không nhận được phản hồi hoàn chỉnh từ máy chủ AI.'
          )
        }
      }
    } catch (err) {
      if (err.name === 'AbortError' || signal?.aborted) {
        return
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
