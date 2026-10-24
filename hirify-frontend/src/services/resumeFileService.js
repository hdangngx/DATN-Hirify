import api from './api'

export async function openResumePdf(fileUrl) {
  if (!fileUrl) throw new Error('CV chưa có đường dẫn file.')
  const url = new URL(fileUrl, window.location.origin)
  const prefix = '/api/v1/resumes/files/'
  if (!url.pathname.startsWith(prefix)) {
    throw new Error('CV này chưa có file PDF được lưu trên Hirify.')
  }

  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Hãy cho phép trình duyệt mở tab mới.')
  tab.document.body.textContent = 'Đang tải CV...'

  try {
    const endpoint = url.pathname.replace(/^\/api\/v1/, '')
    // Gọi kèm ?base64=true để nhận dạng JSON, loại bỏ hoàn toàn khả năng bị IDM chặn đường truyền
    const response = await api.get(`${endpoint}?base64=true`)
    const data = response.data?.data || response.data

    if (data?.base64) {
      // Giải mã Base64 thành mảng byte nhị phân trong bộ nhớ
      const binaryString = atob(data.base64)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }

      // Tạo Blob PDF cục bộ
      const pdfBlob = new Blob([bytes], { type: data.contentType || 'application/pdf' })
      const pdfUrl = URL.createObjectURL(pdfBlob)
      tab.location.replace(pdfUrl)
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 30 * 60 * 1000)
    } else {
      // Dự phòng nếu backend trả về blob thông thường
      const pdf = new Blob([response.data], { type: 'application/pdf' })
      const pdfUrl = URL.createObjectURL(pdf)
      tab.location.replace(pdfUrl)
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 30 * 60 * 1000)
    }
  } catch (error) {
    tab.close()
    throw error
  }
}