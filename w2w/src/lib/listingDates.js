export const DATE_FIELDS = [
  ['manufacturingDate', 'MFD'],
  ['expiryDate', 'EXP'],
  ['bestBeforeDate', 'Best Before'],
  ['useByDate', 'Use By']
]

export const dateInputValue = value => {
  if (!value) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

export const listingExpiry = dates => [dates?.expiryDate, dates?.useByDate].filter(Boolean).sort()[0] || dates?.bestBeforeDate || ''

export function compareListingDates(manualDates = {}, labelData = {}) {
  return DATE_FIELDS.map(([key, label]) => {
    const manual = dateInputValue(manualDates[key])
    const extracted = dateInputValue(labelData[key])
    const rawText = labelData.dateEvidence?.[key]?.rawText || ''
    const status = manual && extracted
      ? manual === extracted ? 'match' : 'mismatch'
      : !manual && extracted ? 'suggested' : 'not_detected'
    const finalStatus = rawText && !extracted && status === 'not_detected' ? 'requires_verification' : status
    return {key, label, manual, extracted, rawText, status: finalStatus}
  })
}
