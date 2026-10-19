
import api from './api'

export async function openResumePdf(fileUrl) {
  if (!fileUrl) throw new Error('CV chưa có đường dẫn file.')

  const url = new URL(fileUrl, window.location.origin)
  const prefix = '/api/v1/resumes/files/'

  if (!url.pathname.startsWith(prefix) || !url.pathname.endsWith('.pdf')) {
    throw new Error('CV này chưa có file PDF được lưu trên Hirify.')
  }

  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Hãy cho phép trình duyệt mở tab mới.')

  tab.document.body.textContent = 'Đang tải CV...'

  try {
    const endpoint = url.pathname.replace(/^\/api\/v1/, '')
    const response = await api.get(endpoint, { responseType: 'blob' })
    const pdf = new Blob([response.data], { type: 'application/pdf' })
    const pdfUrl = URL.createObjectURL(pdf)

    tab.location.replace(pdfUrl)
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 30 * 60 * 1000)
  } catch (error) {
    tab.close()
    throw error
  }
}
