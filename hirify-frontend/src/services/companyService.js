import axios from 'axios'

// Cấu hình Base URL API cho Backend Spring Boot
const API_URL = 'http://localhost:8080/api/v1/companies'

/**
 * Lấy Token từ Local Storage để đính kèm vào Header Authorization
 */
const getAuthHeader = () => {
  const token = localStorage.getItem('hirify_access_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/**
 * Lấy danh sách công ty (Có hỗ trợ lọc theo keyword hoặc pagination)
 * @param {Object} params - Các tham số truy vấn như { keyword, page, size }
 */
const getCompanies = async (params = {}) => {
  try {
    const response = await axios.get(API_URL, {
      params: params,
      headers: getAuthHeader()
    })
    return response.data
  } catch (error) {
    console.error('Lỗi khi gọi API getCompanies:', error)
    throw error
  }
}

/**
 * Lấy thông tin chi tiết một công ty theo ID
 * @param {string|number} id - ID của công ty
 */
const getCompanyById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/${id}`, {
      headers: getAuthHeader()
    })
    return response.data
  } catch (error) {
    console.error(`Lỗi khi gọi API getCompanyById (${id}):`, error)
    throw error
  }
}

/**
 * Tạo mới một công ty (Dành cho Employer/Admin)
 * @param {Object} companyData - Dữ liệu thông tin công ty
 */
const createCompany = async (companyData) => {
  try {
    const response = await axios.post(API_URL, companyData, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    return response.data
  } catch (error) {
    console.error('Lỗi khi gọi API createCompany:', error)
    throw error
  }
}

/**
 * Cập nhật thông tin công ty theo ID
 * @param {string|number} id - ID của công ty cần sửa
 * @param {Object} companyData - Dữ liệu thông tin cập nhật
 */
const updateCompany = async (id, companyData) => {
  try {
    const response = await axios.put(`${API_URL}/${id}`, companyData, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    return response.data
  } catch (error) {
    console.error(`Lỗi khi gọi API updateCompany (${id}):`, error)
    throw error
  }
}

/**
 * Xóa một công ty theo ID
 * @param {string|number} id - ID của công ty cần xóa
 */
const deleteCompany = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/${id}`, {
      headers: getAuthHeader()
    })
    return response.data
  } catch (error) {
    console.error(`Lỗi khi gọi API deleteCompany (${id}):`, error)
    throw error
  }
}

// Export thành Object để dễ dàng import và gọi hàm trong Component React
const companyService = {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany
}

export default companyService