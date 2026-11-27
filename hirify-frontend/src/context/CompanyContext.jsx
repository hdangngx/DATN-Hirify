import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import companyService from '../services/companyService'

const CompanyContext = createContext(null)

export function CompanyProvider({ children }) {
  const { user } = useAuth()
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    if (user?.role !== 'recruiter') {
      setCompanies([])
      setCompanyId(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await companyService.getMyCompanies()
      const companyList = Array.isArray(list) ? list : []
      setCompanies(companyList)
      const saved = companyService.getCurrentCompanyId(user.id)
      const selected = companyList.find(c => c.companyId === saved) || companyList[0]
      setCompanyId(selected?.companyId ?? null)
      if (selected && user?.id) {
        companyService.setCurrentCompanyId(selected.companyId, user.id)
      } else if (user?.id) {
        companyService.clearCurrentCompany(user.id)
      }
      setError('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải thông tin công ty.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.role])

  useEffect(() => { reload() }, [reload])

  const selectCompany = (id) => {
    const selected = companies.find(c => c.companyId === Number(id))
    if (!selected) return
    setCompanyId(selected.companyId)
    if (user?.id) {
      companyService.setCurrentCompanyId(selected.companyId, user.id)
    }
  }

  // Hàm cập nhật công ty & tự động gọi lại reload() để đồng bộ lại trạng thái PENDING lên Header ngay lập tức
  const updateCompanyData = async (id, data) => {
    const result = await companyService.updateCompany(id, data)
    await reload()
    return result
  }

  const company = companies.find(c => c.companyId === companyId) || null
  const companyStatus = !company
    ? 'NO_COMPANY'
    : (company.companyStatus || (company.role ? 'PENDING' : company.status) || 'PENDING')
  const isApproved = Boolean(company && companyStatus === 'APPROVED')

  const value = useMemo(() => ({ 
    companies, 
    company, 
    companyId, 
    companyStatus,
    isApproved,
    loading, 
    error, 
    reload, 
    selectCompany,
    updateCompany: updateCompanyData
  }), [companies, company, companyId, companyStatus, isApproved, loading, error, reload])

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
}

export function useCompany() {
  const value = useContext(CompanyContext)
  if (!value) throw new Error('useCompany requires CompanyProvider')
  return value
}