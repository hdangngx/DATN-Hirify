export const JOB_LEVEL_OPTIONS = [
  { value: 'Intern', label: 'Intern – Thực tập sinh' },
  { value: 'Fresher', label: 'Fresher – Mới tốt nghiệp' },
  { value: 'Junior', label: 'Junior' },
  { value: 'Middle', label: 'Middle' },
  { value: 'Senior', label: 'Senior' },
  { value: 'Lead', label: 'Lead' },
  { value: 'Manager', label: 'Manager' },
  { value: 'Architect', label: 'Architect' },
]

export const SKILL_CATEGORY_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'INFORMATION_TECHNOLOGY', label: 'Công nghệ thông tin' },
  { value: 'BUSINESS', label: 'Kinh doanh' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'FINANCE', label: 'Tài chính' },
  { value: 'DESIGN', label: 'Thiết kế' },
  { value: 'HUMAN_RESOURCES', label: 'Nhân sự' },
  { value: 'OTHER', label: 'Khác' },
]

export function normalizeJobLevel(rawLevel) {
  if (rawLevel == null) return ''
  const trimmed = String(rawLevel).trim()
  if (!trimmed) return ''
  const matched = JOB_LEVEL_OPTIONS.find(
    (option) => option.value.toLowerCase() === trimmed.toLowerCase()
  )
  return matched ? matched.value : trimmed
}

export function getLevelOptionsWithCurrent(currentLevel) {
  const normalized = normalizeJobLevel(currentLevel)
  if (
    !normalized ||
    JOB_LEVEL_OPTIONS.some((option) => option.value === normalized)
  ) {
    return JOB_LEVEL_OPTIONS
  }
  return [...JOB_LEVEL_OPTIONS, { value: normalized, label: normalized }]
}

export function extractJobSkillsState(job) {
  const rawSkills = Array.isArray(job?.skills) ? job.skills : []
  const seen = new Set()
  const selectedSkillIds = []
  const fallbackSkills = []

  for (const skill of rawSkills) {
    if (!skill || skill.id == null) continue
    const id = Number(skill.id)
    if (!Number.isFinite(id) || seen.has(id)) continue
    seen.add(id)
    selectedSkillIds.push(id)
    fallbackSkills.push({
      id,
      name: String(skill.name || `#${id}`).trim(),
      category: skill.category || 'OTHER',
    })
  }

  return { selectedSkillIds, fallbackSkills }
}

export function mergeSkillCatalog(catalogSkills, fallbackSkills) {
  const byId = new Map()

  for (const skill of Array.isArray(fallbackSkills) ? fallbackSkills : []) {
    if (!skill || skill.id == null) continue
    const id = Number(skill.id)
    if (!Number.isFinite(id)) continue
    byId.set(id, {
      id,
      name: String(skill.name || `#${id}`).trim(),
      category: skill.category || 'OTHER',
    })
  }

  for (const skill of Array.isArray(catalogSkills) ? catalogSkills : []) {
    if (!skill || skill.id == null) continue
    const id = Number(skill.id)
    if (!Number.isFinite(id)) continue
    byId.set(id, {
      id,
      name: String(skill.name || `#${id}`).trim(),
      category: skill.category || 'OTHER',
    })
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' })
  )
}

export function toggleSkillSelection(selectedIds, skillId) {
  const id = Number(skillId)
  if (!Number.isFinite(id)) {
    return Array.isArray(selectedIds) ? [...selectedIds] : []
  }

  const normalized = Array.from(
    new Set(
      (Array.isArray(selectedIds) ? selectedIds : [])
        .map(Number)
        .filter(Number.isFinite)
    )
  )

  return normalized.includes(id)
    ? normalized.filter((item) => item !== id)
    : [...normalized, id]
}

export function filterSkills(allSkills, { keyword = '', category = 'ALL' } = {}) {
  const list = Array.isArray(allSkills) ? allSkills : []
  const normalizedKeyword = String(keyword || '').trim().toLowerCase()
  const activeCategory = category || 'ALL'

  return list
    .filter((skill) => {
      if (!skill || !skill.name) return false
      const matchesCategory =
        activeCategory === 'ALL' || skill.category === activeCategory
      const matchesKeyword =
        !normalizedKeyword ||
        String(skill.name).toLowerCase().includes(normalizedKeyword)
      return matchesCategory && matchesKeyword
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }))
}

export function buildJobPayload(form, selectedSkillIds) {
  const minSal =
    form?.minSalary === '' || form?.minSalary == null
      ? null
      : Number(form.minSalary)
  const maxSal =
    form?.maxSalary === '' || form?.maxSalary == null
      ? null
      : Number(form.maxSalary)
  const normalizedSkillIds = Array.from(
    new Set(
      (Array.isArray(selectedSkillIds) ? selectedSkillIds : [])
        .map(Number)
        .filter(Number.isFinite)
    )
  )

  return {
    title: (form?.title || '').trim(),
    description: (form?.description || '').trim(),
    requirements: (form?.requirements || '').trim() || null,
    benefits: (form?.benefits || '').trim() || null,
    level: (form?.level || '').trim() || null,
    location: (form?.location || '').trim(),
    category: form?.category || '',
    jobType: form?.jobType || '',
    minSalary: minSal,
    maxSalary: maxSal,
    deadline: form?.deadline || null,
    skillIds: normalizedSkillIds,
  }
}
