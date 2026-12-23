package com.example.jobportal.service;

import com.example.jobportal.dto.response.CandidateRecommendationResponse;
import com.example.jobportal.dto.response.JobRecommendationResponse;
import org.springframework.data.domain.Page;

public interface AiJobMatchingService {

    /**
     * Lấy danh sách tin tuyển dụng được AI phân tích và gợi ý cho Ứng viên (phân trang)
     *
     * @param userEmail Email ứng viên đang đăng nhập
     * @param page      Số trang (bắt đầu từ 0)
     * @param size      Số lượng bản ghi trên một trang
     * @return Trang kết quả chứa điểm số phù hợp và lý do gợi ý
     */
    Page<JobRecommendationResponse> getRecommendedJobs(String userEmail, int page, int size);

    /**
     * Phân tích chi tiết điểm phù hợp giữa Ứng viên và một công việc cụ thể theo ID
     *
     * @param userEmail Email ứng viên đang đăng nhập
     * @param jobId     ID của tin tuyển dụng cần đối soát
     * @return Báo cáo chi tiết điểm số 5 tiêu chí và danh sách lý do phù hợp
     */
    JobRecommendationResponse getJobMatchDetail(String userEmail, Long jobId);

    /**
     * Gợi ý danh sách Ứng viên phù hợp cho 1 bài đăng tuyển dụng cụ thể (dành cho Nhà tuyển dụng)
     *
     * @param recruiterEmail Email của Nhà tuyển dụng
     * @param companyId      ID công ty đang quản lý
     * @param jobId          ID tin tuyển dụng cần tìm ứng viên
     * @param page           Số trang
     * @param size           Số lượng bản ghi
     * @return Danh sách ứng viên tiềm năng kèm điểm số và phân tích thế mạnh
     */
    Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size
    );
    /**
     * Gợi ý danh sách Ứng viên phù hợp cho 1 bài đăng tuyển dụng cụ thể (dành cho Nhà tuyển dụng)
     * có hỗ trợ tìm kiếm từ khóa và lọc điểm tối thiểu trên toàn bộ tập ứng viên trước khi phân trang.
     */
    default Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size,
            String keyword, Integer minScore
    ) {
        return getRecommendedCandidatesForJob(recruiterEmail, companyId, jobId, page, size);
    }
}