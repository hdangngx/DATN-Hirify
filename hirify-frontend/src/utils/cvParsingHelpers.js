export const CV_POLLING_INTERVAL_MS = 2500

export function hasParsingResumes(resumes) {
  return Array.isArray(resumes) && resumes.some((r) => r?.parsingStatus === 'PARSING')
}

export function detectParsingTransitions(prevResumes, nextResumes) {
  const prevById = new Map(
    (Array.isArray(prevResumes) ? prevResumes : []).map((r) => [r.id, r])
  )
  const completed = []
  const failed = []

  for (const next of Array.isArray(nextResumes) ? nextResumes : []) {
    const prev = prevById.get(next.id)
    if (prev?.parsingStatus === 'PARSING' && next.parsingStatus === 'SUCCESS') {
      completed.push(next)
    } else if (prev?.parsingStatus === 'PARSING' && next.parsingStatus === 'FAILED') {
      failed.push(next)
    }
  }

  return { completed, failed }
}

export function createReviewFormFromParsedData(parsedData) {
  const rawSkills = parsedData?.extractedSkills?.length
    ? parsedData.extractedSkills
    : parsedData?.skills || []

  const skills = Array.from(
    new Set(
      (Array.isArray(rawSkills) ? rawSkills : [])
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean)
    )
  )

  return {
    fullName: parsedData?.fullName || '',
    desiredPosition: parsedData?.desiredPosition || parsedData?.headline || '',
    experienceYears:
      parsedData?.experienceYears !== undefined && parsedData?.experienceYears !== null
        ? String(parsedData.experienceYears)
        : '',
    location: parsedData?.location || '',
    summary: parsedData?.summary || '',
    skills,
  }
}

export function buildApplyCvReviewPayload(form) {
  const trimmedFullName = (form?.fullName || '').trim()
  const trimmedPosition = (form?.desiredPosition || '').trim()
  const trimmedLocation = (form?.location || '').trim()
  const trimmedSummary = (form?.summary || '').trim()

  let experienceYears = null
  const rawExp = form?.experienceYears
  if (rawExp !== '' && rawExp !== null && rawExp !== undefined) {
    const parsed = Number(rawExp)
    if (Number.isFinite(parsed) && parsed >= 0) {
      experienceYears = Math.min(50, Math.round(parsed))
    }
  }

  const skills = Array.from(
    new Set(
      (Array.isArray(form?.skills) ? form.skills : [])
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean)
    )
  )

  const payload = { skills }
  if (trimmedFullName) payload.fullName = trimmedFullName
  if (trimmedPosition) payload.desiredPosition = trimmedPosition
  if (experienceYears !== null) payload.experienceYears = experienceYears
  if (trimmedLocation) payload.location = trimmedLocation
  if (trimmedSummary) payload.summary = trimmedSummary

  return payload
}
