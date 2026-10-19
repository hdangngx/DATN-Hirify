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
      setCompanies(list)
      const saved = companyService.getCurrentCompanyId(user.id)
      const selected = list.find(c => c.companyId === saved) || list[0]
      setCompanyId(selected?.companyId ?? null)
      if (selected) companyService.setCurrentCompanyId(selected.companyId, user.id)
      else companyService.clearCurrentCompany(user.id)
      setError('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải công ty.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.role])

  useEffect(() => { reload() }, [reload])

  const selectCompany = (id) => {
    const selected = companies.find(c => c.companyId === Number(id))
    if (!selected) return
    setCompanyId(selected.companyId)
    companyService.setCurrentCompanyId(selected.companyId, user.id)
  }

  const company = companies.find(c => c.companyId === companyId) || null
  const value = useMemo(() => ({ companies, company, companyId, loading, error, reload, selectCompany }),
    [companies, company, companyId, loading, error, reload])

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
}

export function useCompany() {
  const value = useContext(CompanyContext)
  if (!value) throw new Error('useCompany requires CompanyProvider')
  return value
}
