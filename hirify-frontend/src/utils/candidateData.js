export const SAVED_JOBS_KEY = 'hirify_saved_job_ids'

export function getSavedJobIds() {
  try {
    const value = JSON.parse(
      localStorage.getItem(SAVED_JOBS_KEY) || '[]',
    )
    return Array.isArray(value)
      ? value.map(Number).filter(Number.isFinite)
      : []
  } catch {
    return []
  }
}

export function getProfileCompletion(profile) {
  if (!profile) return 0

  const checks = [
    profile.phoneNumber,
    profile.location,
    profile.headline,
    profile.summary,
    profile.experienceYears !== null &&
      profile.experienceYears !== undefined,
    profile.resumeUrl,
    profile.portfolioUrl,
    Array.isArray(profile.skills)
      ? profile.skills.length > 0
      : profile.skills?.size > 0,
  ]

  return Math.round(
    (checks.filter(Boolean).length / checks.length) * 100,
  )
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
