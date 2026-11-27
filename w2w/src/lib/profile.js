import {SEED_BIZ} from './seed'
import {bizRating, sellable, sum, LIVE} from './domain'

const SEED_SINCE = Date.UTC(2025, 5, 1)

/* One shape for every profile, whether it belongs to a real account or a seeded demo business. */
export function profileOf(users, id) {
  const u = users.find(x => x.id === id)
  if (u) return {id, role: u.role, name: u.name, contact: u.contact, phone: u.phone, email: u.email, since: u.createdAt, ...u.profile}
  const s = SEED_BIZ[id]
  return s ? {id, role: 'business', contact: s.name, since: SEED_SINCE, ...s} : null
}

/* Numbers shown on a profile. Computed from the shared data so they are always current. */
export function statsOf(d, p) {
  if (p.role === 'business') {
    const mine = d.listings.filter(l => l.bizId === p.id && l.status !== 'deleted'), ids = mine.map(l => l.id)
    const done = d.orders.filter(o => ids.includes(o.lid) && o.status === 'completed')
    const given = d.donations.filter(x => x.bizId === p.id && x.status === 'collected')
    const composted = (d.compostCollections || []).filter(x => x.bizId === p.id && x.compostStatus === 'collected')
    return {
      rating: bizRating(d, p.id),
      listings: mine.filter(l => l.status === 'active' && l.type === 'sale' && sellable(d, l) > 0),
      sold: sum(done, o => o.q), donated: sum(given, x => x.act ?? x.q),
      composted: sum(composted, x => Number(x.qty || 0)),
      reviews: d.reviews.filter(r => r.toBizId === p.id).slice(0, 3)
    }
  }
  if (p.role === 'org') {
    if (p.type === 'Compost Facility') {
      const got = (d.compostCollections || []).filter(x => x.compostOrgId === p.id && x.compostStatus === 'collected')
      return {collections: got.length, received: sum(got, x => Number(x.qty || 0))}
    }
    const got = d.donations.filter(x => x.orgId === p.id && x.status === 'collected')
    return {collections: got.length, received: sum(got, x => x.act ?? x.q)}
  }
  return {orders: d.orders.filter(o => o.custId === p.id && o.status === 'completed').length}
}

/* Customers are private people: their phone is only visible to a business that has a live order from them.
   Businesses and organizations are public, so their contact details are always visible. */
export function canSeePhone(d, viewer, p) {
  if (p.role !== 'customer') return true
  if (viewer.id === p.id) return true
  if (viewer.role !== 'business') return false
  const ids = d.listings.filter(l => l.bizId === viewer.id).map(l => l.id)
  return d.orders.some(o => o.custId === p.id && ids.includes(o.lid) && LIVE.includes(o.status))
}
