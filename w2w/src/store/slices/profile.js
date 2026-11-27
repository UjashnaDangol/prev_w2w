import {TYPE_CATS} from '../../lib/domain'
import {validateProfile} from '../../lib/auth'
import {persistMutationAndRefresh} from '../helpers'

/* Everyone can edit their own profile; organizations also edit accepted categories and limits. */
export const createProfileSlice = ({get, me, as}) => ({
  updateProfile: async f => {
    const u = me(); if (!u) return 'Sign in first'
    const first = Object.values(validateProfile(f, u.role, get().users, u.id))[0]
    if (first) return first
    const name = f.name.trim(), profile = {...u.profile, address: f.address.trim()}
    if (u.role !== 'customer') profile.regNo = (f.regNo || '').trim()
    if (u.role === 'business') profile.pick = f.pick
    if (u.role === 'org') profile.desc = (f.desc || '').trim()
    return persistMutationAndRefresh(get, '/profile', 'PATCH', {
      name, contact: u.role === 'customer' ? name : f.contact.trim(), phone: f.phone.trim(),
      address: profile.address, regNo: profile.regNo, pick: profile.pick, desc: profile.desc
    })
  },
  saveProfile: async patch => {
    const u = as('org'); if (!u) return 'Not allowed'
    const {name, ...rest} = patch, p = {...u.profile, ...rest}
    if (name !== undefined && name.trim().length < 2) return 'Enter the organization name'
    if (!(p.min >= 1) || !(p.max >= p.min)) return 'Minimum must be at least 1 and not above the maximum'
    if (!p.cats.length) return 'Accept at least one category'
    if (p.cats.some(c => !TYPE_CATS[p.type].includes(c))) return 'A selected category is not allowed for this organization type'
    return persistMutationAndRefresh(get, '/profile', 'PATCH', {
      name: name?.trim() || u.name, address: p.address, regNo: p.regNo, desc: p.desc,
      cats: p.cats, min: p.min, max: p.max, pickup: p.pickup
    })
  }
})
