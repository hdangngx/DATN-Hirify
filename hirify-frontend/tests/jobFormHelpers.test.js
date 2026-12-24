import test from 'node:test'
import assert from 'node:assert/strict'
import {
  JOB_LEVEL_OPTIONS,
  SKILL_CATEGORY_OPTIONS,
  buildJobPayload,
  extractJobSkillsState,
  filterSkills,
  getLevelOptionsWithCurrent,
  mergeSkillCatalog,
  normalizeJobLevel,
  toggleSkillSelection,
} from '../src/utils/jobFormHelpers.js'

test('JOB_LEVEL_OPTIONS matches all 8 levels checked by AiJobMatchingServiceImpl', () => {
  const expected = [
    ['Intern', 'Intern – Thực tập sinh', 'INTERN'],
    ['Fresher', 'Fresher – Mới tốt nghiệp', 'FRESHER'],
    ['Junior', 'Junior', 'JUNIOR'],
    ['Middle', 'Middle', 'MIDDLE'],
    ['Senior', 'Senior', 'SENIOR'],
    ['Lead', 'Lead', 'LEAD'],
    ['Manager', 'Manager', 'MANAGER'],
    ['Architect', 'Architect', 'ARCHITECT'],
  ]

  assert.equal(JOB_LEVEL_OPTIONS.length, expected.length)
  expected.forEach(([value, label, token], index) => {
    assert.equal(JOB_LEVEL_OPTIONS[index].value, value)
    assert.equal(JOB_LEVEL_OPTIONS[index].label, label)
    assert.ok(value.trim().toUpperCase().includes(token))
  })
  assert.equal(SKILL_CATEGORY_OPTIONS[0].value, 'ALL')
  assert.equal(SKILL_CATEGORY_OPTIONS.length, 8)
})

test('normalizeJobLevel and getLevelOptionsWithCurrent preserve canonical and legacy levels', () => {
  assert.equal(normalizeJobLevel(''), '')
  assert.equal(normalizeJobLevel('   '), '')
  assert.equal(normalizeJobLevel(null), '')
  assert.equal(normalizeJobLevel('JUNIOR'), 'Junior')
  assert.equal(normalizeJobLevel('  senior '), 'Senior')
  assert.equal(normalizeJobLevel('Staff Engineer'), 'Staff Engineer')

  assert.equal(getLevelOptionsWithCurrent('Junior').length, 8)
  const legacyOptions = getLevelOptionsWithCurrent('Staff Engineer')
  assert.equal(legacyOptions.length, 9)
  assert.deepEqual(legacyOptions.at(-1), {
    value: 'Staff Engineer',
    label: 'Staff Engineer',
  })
})

test('extractJobSkillsState and mergeSkillCatalog preserve saved skills when catalog API fails', () => {
  const job = {
    skills: [
      { id: 1, name: 'Java', category: 'INFORMATION_TECHNOLOGY' },
      { id: '2', name: 'Spring Boot', category: 'INFORMATION_TECHNOLOGY' },
      { id: 1, name: 'Java', category: 'INFORMATION_TECHNOLOGY' },
      { id: null, name: 'Invalid' },
    ],
  }

  const { selectedSkillIds, fallbackSkills } = extractJobSkillsState(job)
  assert.deepEqual(selectedSkillIds, [1, 2])
  assert.equal(fallbackSkills.length, 2)

  // Catalog empty (API error) -> previously saved skills remain available
  const mergedWhenCatalogEmpty = mergeSkillCatalog([], fallbackSkills)
  assert.deepEqual(
    mergedWhenCatalogEmpty.map((s) => s.id),
    [1, 2]
  )

  // Catalog loaded -> merged without duplicates
  const merged = mergeSkillCatalog(
    [
      { id: 1, name: 'Java', category: 'INFORMATION_TECHNOLOGY' },
      { id: 3, name: 'Docker', category: 'INFORMATION_TECHNOLOGY' },
    ],
    fallbackSkills
  )
  assert.deepEqual(
    merged.map((s) => s.name),
    ['Docker', 'Java', 'Spring Boot']
  )
})

test('toggleSkillSelection adds, removes, and deduplicates numeric IDs', () => {
  assert.deepEqual(toggleSkillSelection([], 5), [5])
  assert.deepEqual(toggleSkillSelection([5, '5', 2], 7), [5, 2, 7])
  assert.deepEqual(toggleSkillSelection([5, 2, 7], '2'), [5, 7])
  assert.deepEqual(toggleSkillSelection([5], 5), [])
})

test('filterSkills filters by name and category and handles empty result', () => {
  const catalog = [
    { id: 1, name: 'Java', category: 'INFORMATION_TECHNOLOGY' },
    { id: 2, name: 'Spring Boot', category: 'INFORMATION_TECHNOLOGY' },
    { id: 3, name: 'SEO', category: 'MARKETING' },
    { id: 4, name: 'Figma', category: 'DESIGN' },
  ]

  assert.deepEqual(
    filterSkills(catalog, { keyword: '  spring ', category: 'ALL' }).map((s) => s.id),
    [2]
  )
  assert.deepEqual(
    filterSkills(catalog, { keyword: '', category: 'MARKETING' }).map((s) => s.id),
    [3]
  )
  assert.deepEqual(
    filterSkills(catalog, { keyword: 'java', category: 'MARKETING' }),
    []
  )
})

test('buildJobPayload sends numeric skillIds, clears with empty array, and sends null for empty level', () => {
  const created = buildJobPayload(
    {
      title: '  Java Developer ',
      description: '  Backend APIs ',
      requirements: '  ',
      benefits: ' Insurance ',
      level: ' Junior ',
      location: ' Hà Nội ',
      category: 'INFORMATION_TECHNOLOGY',
      jobType: 'FULL_TIME',
      minSalary: '15000000',
      maxSalary: '',
      deadline: '2027-01-31',
    },
    ['1', 2, 1, 'bad']
  )

  assert.equal(created.title, 'Java Developer')
  assert.equal(created.requirements, null)
  assert.equal(created.benefits, 'Insurance')
  assert.equal(created.level, 'Junior')
  assert.equal(created.minSalary, 15000000)
  assert.equal(created.maxSalary, null)
  assert.deepEqual(created.skillIds, [1, 2])
  assert.ok(created.skillIds.every((id) => typeof id === 'number'))

  const emptyOptional = buildJobPayload(
    {
      title: 'General Role',
      description: 'Description',
      location: 'Đà Nẵng',
      category: 'OTHER',
      jobType: 'FULL_TIME',
      level: '',
      minSalary: '',
      maxSalary: '',
      deadline: '',
    },
    []
  )
  assert.equal(emptyOptional.level, null)
  assert.deepEqual(emptyOptional.skillIds, [])
})
