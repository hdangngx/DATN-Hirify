import api from './api'

const dataOf = (response) => response.data?.data ?? response.data

const notificationApi = {
  async list(page = 0, size = 10) {
    return dataOf(await api.get('/notifications', { params: { page, size } }))
  },
  async unreadCount() {
    return dataOf(await api.get('/notifications/unread-count'))
  },
  async markRead(id) {
    return api.patch(`/notifications/${id}/read`)
  },
  async markAllRead() {
    return api.patch('/notifications/read-all')
  },
  async remove(id) {
    return api.delete(`/notifications/${id}`)
  },
}

export default notificationApi
