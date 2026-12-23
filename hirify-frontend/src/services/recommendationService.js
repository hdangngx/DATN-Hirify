import api from './api';

/**
 * GET /api/v1/candidate/recommendations
 * Lấy danh sách việc làm được AI gợi ý cho Ứng viên (có phân trang)
 */
export const getRecommendedJobs = async (page = 0, size = 10) => {
  const response = await api.get('/candidate/recommendations', {
    params: { page, size }
  });
  return response.data; // Trả về ApiResponse chứa Page<JobRecommendationResponse>
};

/**
 * GET /api/v1/candidate/recommendations/jobs/{jobId}
 * Lấy phân tích chi tiết điểm số phù hợp giữa CV của Ứng viên và 1 công việc
 */
export const getJobMatchDetail = async (jobId) => {
  const response = await api.get(`/candidate/recommendations/jobs/${jobId}`);
  return response.data;
};

/**
 * GET /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates
 * hoặc GET /api/v1/recruiter/companies/{companyId}/recommended-candidates (khi jobId == null)
 * Lấy danh sách Ứng viên được AI gợi ý cho Nhà tuyển dụng (có phân trang, lọc từ khóa và điểm)
 */
export const getRecommendedCandidates = async (companyId, jobId, page = 0, size = 10, { keyword, minScore } = {}) => {
  const url = jobId
    ? `/recruiter/companies/${companyId}/jobs/${jobId}/recommended-candidates`
    : `/recruiter/companies/${companyId}/recommended-candidates`;
  const params = { page, size };
  if (keyword && keyword.trim()) params.keyword = keyword.trim();
  if (minScore != null && Number(minScore) > 0) params.minScore = Number(minScore);
  const response = await api.get(url, { params });
  return response.data;
};