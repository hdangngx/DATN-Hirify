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

export function buildRecommendations(profile, jobs = []) {
  const profileSkills = new Set(
    (profile?.skills || [])
      .map((skill) =>
        String(skill?.name || '').toLowerCase().trim(),
      )
      .filter(Boolean),
  )

  const headlineWords = String(profile?.headline || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/i)
    .filter((word) => word.length >= 3)

  const location = String(profile?.location || '')
    .toLowerCase()
    .trim()

  return jobs
    .map((job) => {
      const jobSkills = (job?.skills || [])
        .map((skill) =>
          String(skill?.name || '').toLowerCase().trim(),
        )
        .filter(Boolean)

      const matchedSkills = jobSkills.filter((skill) =>
        profileSkills.has(skill),
      )

      let score = 0
      const reasons = []

      if (jobSkills.length > 0 && profileSkills.size > 0) {
        const skillScore =
          (matchedSkills.length / jobSkills.length) * 60
        score += skillScore

        if (matchedSkills.length > 0) {
          reasons.push(
            `Khớp kỹ năng: ${matchedSkills
              .slice(0, 3)
              .join(', ')}`,
          )
        }
      }

      if (
        location &&
        String(job?.location || '')
          .toLowerCase()
          .includes(location)
      ) {
        score += 25
        reasons.push('Đúng địa điểm trong hồ sơ')
      }

      const haystack = [
        job?.title,
        job?.description,
        ...(jobSkills || []),
      ]
        .join(' ')
        .toLowerCase()

      const matchedHeadlineWords = headlineWords.filter(
        (word) => haystack.includes(word),
      )

      if (headlineWords.length > 0) {
        score +=
          (matchedHeadlineWords.length /
            headlineWords.length) *
          15

        if (matchedHeadlineWords.length > 0) {
          reasons.push('Phù hợp định hướng nghề nghiệp')
        }
      }

      return {
        ...job,
        matchScore: Math.min(100, Math.round(score)),
        reasons:
          reasons.length > 0
            ? reasons
            : ['Chưa đủ dữ liệu hồ sơ để đánh giá sâu'],
      }
    })
    .sort((a, b) => b.matchScore - a.matchScore)
}
