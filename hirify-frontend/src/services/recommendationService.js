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
 * Lấy danh sách Ứng viên được AI gợi ý cho bài đăng của Nhà tuyển dụng
 */
export const getRecommendedCandidates = async (companyId, jobId, page = 0, size = 10) => {
  const response = await api.get(
    `/recruiter/companies/${companyId}/jobs/${jobId}/recommended-candidates`,
    { params: { page, size } }
  );
  return response.data;
};