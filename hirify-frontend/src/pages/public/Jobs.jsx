import React, { useState, useEffect } from 'react';
import jobService from '../../services/jobService';
import publicService from '../../services/publicService';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // State bộ lọc kết nối Backend
  const [filters, setFilters] = useState({
    keyword: '',
    categoryId: '',
    jobType: [], // ['FULL_TIME', 'PART_TIME', 'INTERN', 'REMOTE']
    salaryRange: '' // 'UNDER_15', '15_25', '25_40', 'ABOVE_40'
  });

  // Tải danh mục ngành nghề cho Dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await publicService.getCategories();
        setCategories(res?.data || res || []);
      } catch (err) {
        console.error("Lỗi tải danh mục ngành nghề:", err);
      }
    };
    fetchCategories();
  }, []);

  // Gọi API lấy danh sách việc làm theo điều kiện lọc
  const fetchJobs = async () => {
    try {
      setLoading(true);
      const params = {
        keyword: filters.keyword || undefined,
        categoryId: filters.categoryId || undefined,
        jobType: filters.jobType.length ? filters.jobType.join(',') : undefined,
        salaryRange: filters.salaryRange || undefined,
      };
      const res = await jobService.getJobs(params);
      setJobs(res?.data?.content || res?.data || res || []);
    } catch (err) {
      console.error("Lỗi tải danh sách việc làm:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [filters.categoryId, filters.jobType, filters.salaryRange]);

  const handleJobTypeChange = (type) => {
    setFilters((prev) => {
      const exists = prev.jobType.includes(type);
      const updated = exists
        ? prev.jobType.filter((t) => t !== type)
        : [...prev.jobType, type];
      return { ...prev, jobType: updated };
    });
  };

  const handleResetFilters = () => {
    setFilters({
      keyword: '',
      categoryId: '',
      jobType: [],
      salaryRange: ''
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* CỘT BỘ LỌC (SIDEBAR) */}
      <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 h-fit">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
            ⚙️ Bộ lọc
          </h3>
          <button
            onClick={handleResetFilters}
            className="text-sm text-gray-500 hover:text-emerald-700 transition-colors"
          >
            Xóa tất cả
          </button>
        </div>

        {/* 1. Ngành nghề */}
        <div className="mb-6 pb-6 border-b border-gray-100">
          <label className="block text-sm font-semibold text-gray-900 mb-3">Ngành nghề</label>
          <select
            value={filters.categoryId}
            onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Tất cả ngành nghề</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* 2. Hình thức làm việc */}
        <div className="mb-6 pb-6 border-b border-gray-100">
          <label className="block text-sm font-semibold text-gray-900 mb-3">Hình thức làm việc</label>
          <div className="space-y-3">
            {[
              { label: 'Toàn thời gian', value: 'FULL_TIME' },
              { label: 'Bán thời gian', value: 'PART_TIME' },
              { label: 'Thực tập', value: 'INTERN' },
              { label: 'Làm từ xa', value: 'REMOTE' }
            ].map((item) => (
              <label key={item.value} className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.jobType.includes(item.value)}
                  onChange={() => handleJobTypeChange(item.value)}
                  className="w-4 h-4 rounded text-emerald-800 focus:ring-emerald-500 border-gray-300"
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>

        {/* 3. Mức lương */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-3">Mức lương</label>
          <select
            value={filters.salaryRange}
            onChange={(e) => setFilters({ ...filters, salaryRange: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-gray-50/50"
          >
            <option value="">Tất cả mức lương</option>
            <option value="UNDER_15">Dưới 15 triệu</option>
            <option value="15_25">15 - 25 triệu</option>
            <option value="25_40">25 - 40 triệu</option>
            <option value="ABOVE_40">Trên 40 triệu</option>
          </select>
        </div>
      </div>

      {/* CỘT DANH SÁCH VIỆC LÀM */}
      <div className="lg:col-span-3">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Đang tải danh sách việc làm...</div>
        ) : (
          <div className="space-y-4">
            {jobs.length > 0 ? (
              jobs.map((job) => (
                <div key={job.id} className="p-6 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition-shadow">
                  <h4 className="font-bold text-lg text-gray-900">{job.title}</h4>
                  <p className="text-sm text-gray-500">{job.companyName} • 📍 {job.location}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">Không tìm thấy việc làm phù hợp.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Jobs;