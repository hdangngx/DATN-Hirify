export const JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE =
  'Không thể xóa tin tuyển dụng vì đã có lịch phỏng vấn liên quan. Vui lòng đóng tin tuyển dụng thay thế.'

const SQL_ERROR_PATTERN =
  /violates foreign key|foreign key constraint|constraint\s+"|relation\s+"|table\s+"|jdbc|sqlstate|org\.hibernate|postgresql|fkey/i

export function sanitizeJobActionError(err, fallback = 'Không thể thực hiện thao tác. Vui lòng thử lại.') {
  const status = err?.response?.status
  const raw = typeof err?.response?.data?.message === 'string'
    ? err.response.data.message.trim()
    : typeof err?.message === 'string'
      ? err.message.trim()
      : ''

  if (raw && SQL_ERROR_PATTERN.test(raw)) {
    if (/interviews/i.test(raw) || status === 409) {
      return JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE
    }
    return fallback
  }

  if (raw) {
    return raw
  }

  if (status === 409) {
    return JOB_DELETE_INTERVIEW_CONFLICT_MESSAGE
  }

  return fallback
}

export function parseJobIdParam(rawValue) {
  if (rawValue == null || String(rawValue).trim() === '') {
    return { jobId: null, isInvalid: false }
  }
  const normalized = String(rawValue).trim()
  if (/^[1-9]\d*$/.test(normalized)) {
    return { jobId: Number(normalized), isInvalid: false }
  }
  return { jobId: null, isInvalid: true }
}

export function buildRecruiterJobApplicationsUrl(jobId) {
  return `/recruiter/applications?jobId=${jobId}`
}
