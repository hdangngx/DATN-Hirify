import api from './api.js'

export function extractResumeFileName(fileUrl) {
  if (!fileUrl) throw new Error('CV chưa có đường dẫn file.')

  // Chuẩn hóa trích xuất fileName từ nhiều dạng đường dẫn khác nhau
  // Hỗ trợ: /api/v1/resumes/files/x.pdf, /api/v1/resumes/x.pdf, x.pdf hoặc full URL
  let fileName = ''
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
    const url = new URL(fileUrl, origin)
    fileName = url.pathname.split('/').filter(Boolean).pop() || ''
  } catch {
    fileName = String(fileUrl).split('/').filter(Boolean).pop() || ''
  }

  if (!fileName) {
    throw new Error('CV này chưa có file PDF được lưu trên Hirify.')
  }

  if (!fileName.toLowerCase().endsWith('.pdf') && !fileName.includes('.')) {
    fileName = `${fileName}.pdf`
  }

  return fileName
}

export async function fetchResumePdfBlobUrl(fileUrl) {
  const fileName = extractResumeFileName(fileUrl)
  // Gọi kèm ?base64=true để nhận dạng JSON, loại bỏ hoàn toàn khả năng bị IDM chặn đường truyền
  const response = await api.get(`/resumes/files/${fileName}`, {
    params: { base64: true },
  })
  const data = response.data?.data !== undefined ? response.data.data : response.data

  if (data?.base64) {
    // Giải mã Base64 thành mảng byte nhị phân trong bộ nhớ
    const binaryString = atob(data.base64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    const pdfBlob = new Blob([bytes], { type: data.contentType || 'application/pdf' })
    return URL.createObjectURL(pdfBlob)
  }

  // Dự phòng nếu backend trả về blob/binary thông thường
  if (data instanceof Blob || data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    const pdfBlob = data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' })
    return URL.createObjectURL(pdfBlob)
  }

  throw new Error('Không thể tạo luồng xem trước tệp CV.')
}

export async function openResumePdf(fileUrl) {
  extractResumeFileName(fileUrl)

  const tab = window.open('about:blank', '_blank')
  if (!tab) throw new Error('Hãy cho phép trình duyệt mở tab mới.')
  tab.document.body.textContent = 'Đang tải CV...'

  try {
    const pdfUrl = await fetchResumePdfBlobUrl(fileUrl)
    tab.location.replace(pdfUrl)
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 30 * 60 * 1000)
  } catch (error) {
    tab.close()
    throw error
  }
}