export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const normEmail = e => e.trim().toLowerCase()
export const phoneDigits = p => String(p == null ? '' : p).replace(/\D/g, '')
export const phoneKey = p => phoneDigits(p).slice(-10)
/* phone numbers are exactly 10 digits, nothing else */
export const PHONE_LEN = 10
export const phoneOk = p => /^\d{10}$/.test(String(p == null ? '' : p).trim())
export const panOk = p => {
  const value = String(p == null ? '' : p).trim()
  return !value || /^\d{9}$/.test(value)
}

export const strength = pw => {
  let s = 0
  if (pw.length >= 8) s++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++
  return s
}

/* returns {field: message}; empty object means valid */
export function validateSignup(f, users) {
  const e = {}, role = f.role
  if (f.name.trim().length < 2) e.name = 'Enter your full name'
  if (!EMAIL.test(f.email.trim())) e.email = 'Enter a valid email address'
  else if (users.some(u => u.email === normEmail(f.email))) e.email = 'An account with this email already exists'
  if (!phoneOk(f.phone)) e.phone = 'Phone number must be exactly 10 digits'
  else if (users.some(u => phoneKey(u.phone) === phoneKey(f.phone))) e.phone = 'This phone number is already registered'
  if (f.password.length < 8) e.password = 'Use at least 8 characters'
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Include at least one letter and one number'
  if (f.confirm !== f.password) e.confirm = 'Passwords do not match'
  if (f.address.trim().length < 3) e.address = role === 'customer' ? 'Enter your area or address' : 'Enter the address'
  if (role === 'business' && f.bizName.trim().length < 2) e.bizName = 'Enter the business name'
  if (role === 'org') {
    if (f.orgName.trim().length < 2) e.orgName = 'Enter the organization name'
    if (!['Food Bank', 'Animal Shelter', 'Compost Facility'].includes(f.orgType)) e.orgType = 'Choose an organization type'
  }
  if (role !== 'customer' && !panOk(f.regNo || '')) e.regNo = 'PAN number must contain exactly 9 digits'
  return e
}

/* profile edit: same rules as sign-up for the fields that can be changed; the phone may stay as it is */
export function validateProfile(f, role, users, selfId) {
  const e = {}
  if (f.name.trim().length < 2) e.name = role === 'customer' ? 'Enter your full name' : role === 'business' ? 'Enter the business name' : 'Enter the organization name'
  if (role !== 'customer' && f.contact.trim().length < 2) e.contact = 'Enter the contact person'
  if (!phoneOk(f.phone)) e.phone = 'Phone number must be exactly 10 digits'
  else if (users.some(u => u.id !== selfId && phoneKey(u.phone) === phoneKey(f.phone))) e.phone = 'This phone number is already registered'
  if (f.address.trim().length < 3) e.address = 'Enter the address'
  if (role !== 'customer' && !panOk(f.regNo || '')) e.regNo = 'PAN number must contain exactly 9 digits'
  return e
}
