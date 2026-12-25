// Shared completeness checklist for the candidate dashboard and profile editor.
const hasText = value => typeof value === 'string' && value.trim().length > 0

export function getProfileChecklist(profile, resumes) {
  if (!Array.isArray(resumes)) throw new Error('Chưa tải được danh sách CV.')
  const hasCv = resumes.some(resume => hasText(resume?.fileUrl))
  const years = profile?.experienceYears
  const hasExperience = (typeof years === 'number' || hasText(years)) &&
    Number.isFinite(Number(years)) && Number(years) >= 0
  const skills = profile?.skills
  return [
    { label: 'Tiêu đề nghề nghiệp', done: hasText(profile?.headline) },
    { label: 'Giới thiệu bản thân', done: hasText(profile?.summary) },
    { label: 'Kinh nghiệm', done: hasExperience },
    { label: 'Địa điểm', done: hasText(profile?.location) },
    { label: 'Số điện thoại', done: hasText(profile?.phoneNumber) },
    { label: 'Portfolio / GitHub', done: hasText(profile?.portfolioUrl) },
    { label: 'Kỹ năng', done: Array.isArray(skills) ? skills.length > 0 : (skills?.size ?? 0) > 0 },
    { label: 'CV đính kèm', done: hasCv },
  ]
}

export function getProfileCompletion(profile, resumes) {
  const checklist = getProfileChecklist(profile, resumes)
  return Math.round(checklist.filter(item => item.done).length / checklist.length * 100)
}
