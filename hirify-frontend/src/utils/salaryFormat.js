const VND_GROUP_RE = /\B(?=(\d{3})+(?!\d))/g

function toPositiveFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return null
  return num
}

export function formatSalaryDigits(value) {
  if (value === null || value === undefined || value === '') return ''
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return ''
  return Math.round(num).toString().replace(VND_GROUP_RE, '.')
}

export function formatExpectedSalaryVnd(value) {
  const num = toPositiveFiniteNumber(value)
  if (num === null) return ''
  return `${Math.round(num).toString().replace(VND_GROUP_RE, '.')} VNĐ/tháng`
}

export function formatSalaryInput(raw) {
  if (raw === null || raw === undefined) return ''
  const str = String(raw).trim()
  if (str === '') return ''
  if (str.startsWith('-')) return str
  const cleaned = str.replace(/[^\d]/g, '')
  if (cleaned === '') return str
  const normalized = cleaned.replace(/^0+(?=\d)/, '')
  return normalized.replace(VND_GROUP_RE, '.')
}

export function parseExpectedSalaryInput(raw) {
  if (raw === null || raw === undefined) {
    return { valid: true, value: null, error: '' }
  }
  const str = String(raw).trim()
  if (str === '') {
    return { valid: true, value: null, error: '' }
  }
  if (str.startsWith('-')) {
    return {
      valid: false,
      value: null,
      error: 'Mức lương mong muốn phải lớn hơn 0 VNĐ/tháng.',
    }
  }
  const stripped = str.replace(/[\s.,]/g, '')
  if (!/^\d+$/.test(stripped)) {
    return {
      valid: false,
      value: null,
      error: 'Vui lòng chỉ nhập số tiền hợp lệ theo đơn vị VNĐ/tháng.',
    }
  }
  const num = Number(stripped)
  if (!Number.isFinite(num) || num <= 0) {
    return {
      valid: false,
      value: null,
      error: 'Mức lương mong muốn phải lớn hơn 0 VNĐ/tháng.',
    }
  }
  if (num > 9999999999999) {
    return {
      valid: false,
      value: null,
      error: 'Mức lương mong muốn vượt quá giới hạn cho phép.',
    }
  }
  return { valid: true, value: num, error: '' }
}

export function getSalaryMatchDisplay(item = {}) {
  const rawScore = item?.salaryMatchScore
  const hasNumericScore =
    rawScore !== null &&
    rawScore !== undefined &&
    rawScore !== '' &&
    Number.isFinite(Number(rawScore))
  const explicitlyUnevaluated = item?.salaryEvaluated === false
  const evaluated = !explicitlyUnevaluated && hasNumericScore

  if (!evaluated) {
    return {
      evaluated: false,
      label: 'Chưa đủ dữ liệu',
      score: null,
      barWidth: null,
      reason:
        item?.salaryReason ||
        'Tiêu chí mức lương chưa được đánh giá. Tổng điểm tạm thời chuẩn hóa theo 90% trọng số các tiêu chí còn lại.',
    }
  }

  const clamped = Math.max(0, Math.min(100, Number(rawScore)))
  const rounded = Math.round(clamped)
  return {
    evaluated: true,
    label: `${rounded}%`,
    score: clamped,
    barWidth: clamped,
    reason: item?.salaryReason || null,
  }
}
