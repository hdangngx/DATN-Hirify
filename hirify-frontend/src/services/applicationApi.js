import api from './api'

const unwrap = (response) => response.data.data

function normalizeResumePath(fileUrl) {
  if (!fileUrl) return ''

  return fileUrl.startsWith('/api/v1/')
    ? fileUrl.slice('/api/v1'.length)
    : fileUrl
}

async function openAuthenticatedFile(fileUrl) {
  if (!fileUrl) {
    throw new Error('CV không có đường dẫn file')
  }

  if (/^https?:\/\//i.test(fileUrl)) {
    window.open(fileUrl, '_blank', 'noopener,noreferrer')
    return
  }

  const previewWindow = window.open('about:blank', '_blank')

  try {
    const response = await api.get(
      normalizeResumePath(fileUrl),
      { responseType: 'blob' },
    )

    const blobUrl = URL.createObjectURL(response.data)

    if (previewWindow) {
      previewWindow.location.href = blobUrl
    } else {
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
    }

    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 60_000)
  } catch (error) {
    previewWindow?.close()
    throw error
  }
}

const applicationApi = {
  async applyJob({ jobId, resumeId, coverLetter }) {
    return unwrap(
      await api.post('/applications/apply', {
        jobId,
        resumeId,
        coverLetter: coverLetter?.trim() || null,
      }),
    )
  },

  async getMyApplications(page = 0, size = 20) {
    return unwrap(
      await api.get('/applications/my-applications', {
        params: { page, size },
      }),
    )
  },

  async getCompanyApplications(companyId, page = 0, size = 200) {
    return unwrap(
      await api.get(`/applications/companies/${companyId}`, {
        params: { page, size },
      }),
    )
  },

  async getJobApplications(companyId, jobId, page = 0, size = 50) {
    return unwrap(
      await api.get(
        `/applications/companies/${companyId}/jobs/${jobId}`,
        { params: { page, size } },
      ),
    )
  },

  async updateStatus(companyId, applicationId, status) {
    return unwrap(
      await api.put(
        `/applications/companies/${companyId}/${applicationId}/status`,
        { status },
      ),
    )
  },

  async openResume(fileUrl) {
    return openAuthenticatedFile(fileUrl)
  },
}

export default applicationApi
