import jobService from './jobService'

// Job operations delegate to jobService to prevent divergent implementations
// of the same endpoints. Company operations live in companyService.js.
export const recruiterApi = {
  getCompanyJobs: async (companyId, page = 0, size = 10) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Vui lòng chọn hoặc tạo công ty trước khi tải danh sách công việc.')
    }
    return jobService.getCompanyJobs(companyId, page, size)
  },
  createJob: async (companyId, jobData) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Chưa chọn công ty để đăng tin.')
    }
    return jobService.createJob(companyId, jobData)
  },
  updateJob: jobService.updateJob,
  closeJob: jobService.closeJob,
  publishJob: jobService.publishJob,
  deleteJob: jobService.deleteJob,
}

export default recruiterApi
