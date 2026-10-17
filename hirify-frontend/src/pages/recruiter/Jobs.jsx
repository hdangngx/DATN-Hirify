// src/pages/recruiter/Jobs.jsx
import React, { useState, useEffect } from "react";
import PageHeader from "../../components/PageHeader";
import candidateApi from "../../services/candidateApi";
import recruiterApi from "../../services/recruiterApi";

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      // Gọi API lấy danh sách công việc của Recruiter
      const response = await recruiterApi.getJobs();
      // Giả định response trả về mảng hoặc object chứa data
      setJobs(response?.data || response || []);
    } catch (err) {
      console.error("Lỗi khi tải danh sách công việc:", err);
      setError("Không thể tải danh sách công việc. Vui lòng thử lại sau!");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa bài tuyển dụng này?")) return;
    try {
      await recruiterApi.deleteJob(id);
      setJobs((prevJobs) => prevJobs.filter((job) => job._id !== id && job.id !== id));
    } catch (err) {
      console.error("Lỗi khi xóa bài tuyển dụng:", err);
      alert("Xóa không thành công!");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Quản lý tin tuyển dụng" 
        subtitle="Danh sách các công việc bạn đã đăng tuyển" 
      />

      {loading && <div className="py-8 text-center text-gray-500">Đang tải dữ liệu...</div>}

      {error && (
        <div className="p-4 my-4 text-red-700 bg-red-100 rounded-md">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="mt-6 bg-white shadow overflow-hidden sm:rounded-md">
          {jobs.length === 0 ? (
            <div className="p-6 text-center text-gray-500">Chưa có tin tuyển dụng nào được tạo.</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {jobs.map((job) => (
                <li key={job.id || job._id} className="p-4 hover:bg-gray-50 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{job.title}</h3>
                    <p className="text-sm text-gray-500">
                      Địa điểm: {job.location || "N/A"} | Mức lương: {job.salary || "Thỏa thuận"}
                    </p>
                    <span className={`inline-block mt-2 px-2 py-1 text-xs font-semibold rounded ${
                      job.status === "active" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                    }`}>
                      {job.status === "active" ? "Đang tuyển" : "Đã đóng"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleDelete(job.id || job._id)}
                      className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                    >
                      Xóa
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default Jobs;