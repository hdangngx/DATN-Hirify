import { Navigate, Route, Routes } from 'react-router'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import RouteEffects from './components/RouteEffects'
import DashboardLayout from './layouts/DashboardLayout'
import { CompanyProvider } from './context/CompanyContext'
import PublicLayout from './layouts/PublicLayout'
import Home from './pages/public/Home'
import Jobs from './pages/public/Jobs'
import JobDetail from './pages/public/JobDetail'
import Companies from './pages/public/Companies'
import CompanyDetail from './pages/public/CompanyDetail'
import { AboutPage, PrivacyPage, TermsPage } from './pages/public/InfoPages'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import VerifyRegistration from './pages/public/VerifyRegistration'
import ForgotPassword from './pages/public/ForgotPassword'
import NotFound from './pages/public/NotFound'
import CandidateDashboard from './pages/candidate/Dashboard'
import CandidateProfile from './pages/candidate/Profile'
import CandidateCV from './pages/candidate/CV'
import CandidateApplications from './pages/candidate/Applications'
import CandidateSavedJobs from './pages/candidate/SavedJobs'
import CandidateRecommendations from './pages/candidate/Recommendations'
import AIChat from './pages/shared/AIChat'
import RecruiterDashboard from './pages/recruiter/Dashboard'
import RecruiterCompany from './pages/recruiter/Company'
import RecruiterJobs from './pages/recruiter/Jobs'
import RecruiterJobForm from './pages/recruiter/JobForm'
import RecruiterApplications from './pages/recruiter/Applications'
import RecruiterStatistics from './pages/recruiter/Statistics'
import RecruiterCandidateRecommendations from './pages/recruiter/CandidateRecommendations'
import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'
import AdminCompanies from './pages/admin/Companies'
import AdminJobs from './pages/admin/Jobs'
import AdminCategories from './pages/admin/Categories'
import AdminSkills from './pages/admin/Skills'
import AdminChatLogs from './pages/admin/ChatLogs'

function Guard({ role, children }) {
  return <ProtectedRoute role={role}>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <Routes>
        {/* Khu vực công khai (Public) */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="jobs/:id" element={<JobDetail />} />
          <Route path="companies" element={<Companies />} />
          <Route path="companies/:id" element={<CompanyDetail />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
        </Route>

        {/* Luồng Xác thực (Authentication) */}
        <Route path="login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="verify-registration" element={<VerifyRegistration />} />
        <Route path="forgot-password" element={<ForgotPassword />} />

        {/* Khu vực Ứng viên (Candidate) */}
        <Route
          path="candidate"
          element={
            <Guard role="candidate">
              <DashboardLayout />
            </Guard>
          }
        >
          <Route index element={<CandidateDashboard />} />
          <Route path="profile" element={<CandidateProfile />} />
          <Route path="cv" element={<CandidateCV />} />
          <Route path="applications" element={<CandidateApplications />} />
          <Route path="saved" element={<CandidateSavedJobs />} />
          <Route path="recommendations" element={<CandidateRecommendations />} />
          <Route path="ai" element={<AIChat />} />
        </Route>

        {/* Khu vực Nhà tuyển dụng (Recruiter) */}
        <Route
          path="recruiter"
          element={
            <Guard role="recruiter">
              <CompanyProvider>
                <DashboardLayout />
              </CompanyProvider>
            </Guard>
          }
        >
          <Route index element={<RecruiterDashboard />} />
          <Route path="company" element={<RecruiterCompany />} />
          <Route path="jobs" element={<RecruiterJobs />} />
          <Route path="jobs/new" element={<RecruiterJobForm />} />
          <Route path="jobs/:id/edit" element={<RecruiterJobForm />} />
          <Route path="applications" element={<RecruiterApplications />} />
          <Route path="statistics" element={<RecruiterStatistics />} />
          <Route path="recommendations" element={<RecruiterCandidateRecommendations />} />
          <Route path="ai" element={<AIChat />} />
        </Route>

        {/* Khu vực Quản trị viên (Admin) */}
        <Route
          path="admin"
          element={
            <Guard role="admin">
              <DashboardLayout />
            </Guard>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="companies" element={<AdminCompanies />} />
          <Route path="jobs" element={<AdminJobs />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="skills" element={<AdminSkills />} />
          <Route path="chat-logs" element={<AdminChatLogs />} />
        </Route>

        {/* Trang 404 Điều hướng fallback */}
        <Route path="/404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </>
  )
}