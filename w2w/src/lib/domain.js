import {Wheat,Utensils,Carrot,Apple,Package,Recycle} from 'lucide-react'

export const FEE = 50
export const CATS = ['Bakery', 'Meals', 'Vegetables', 'Fruits', 'Packaged', 'Organic Scraps']
export const CAT_ICON = {Bakery: Wheat, Meals: Utensils, Vegetables: Carrot, Fruits: Apple, Packaged: Package, 'Organic Scraps': Recycle}

/* Organization types and which categories each may accept.
   Compost facilities may take any category because expired food is composted, not eaten. */
export const ORG_TYPES = ['Food Bank', 'Animal Shelter', 'Compost Facility']
export const ORG_INFO = {
  'Food Bank': 'Receives safe, in-date food for people in need.',
  'Animal Shelter': 'Receives suitable fruit and vegetables for animal feed.',
  'Compost Facility': 'Receives organic scraps and expired food for composting.'
}
export const TYPE_CATS = {
  'Food Bank': ['Bakery', 'Meals', 'Vegetables', 'Fruits', 'Packaged'],
  'Animal Shelter': ['Vegetables', 'Fruits'],
  'Compost Facility': [...CATS]
}

/* Order flow. There is no "preparing" stage. */
export const NEXT = {reserved: 'confirmed', confirmed: 'ready'}
export const stepsOf = o => o.mode === 'delivery'
  ? ['reserved', 'confirmed', 'ready', 'out for delivery', 'completed']
  : ['reserved', 'confirmed', 'ready', 'completed']
export const stageLabel = (s, o) => s === 'completed' ? (o.mode === 'delivery' ? 'delivered' : 'picked up') : s
export const LIVE = ['reserved', 'confirmed', 'ready', 'out for delivery']
export const ORDER_FILTERS = ['all', ...LIVE, 'completed', 'cancelled']
export const RIDER = {n: 'Bikash Tamang', ph: '+977 98XXXXXXXX'}

/* ---------- small helpers ---------- */
const pad = n => String(n).padStart(2, '0')
export const dstr = (n = 0) => {
  const d = new Date(Date.now() + n * 864e5)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const rid = () => Math.random().toString(36).slice(2, 8)
export const otp = () => String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000)
export const sum = (a, f) => a.reduce((x, y) => x + f(y), 0)
export const off = l => Math.round((1 - l.price / l.orig) * 100)
export const timeAgo = ts => {
  const m = Math.floor((Date.now() - ts) / 6e4)
  if (m < 1) return 'Just now'
  if (m < 60) return m + ' min ago'
  const h = Math.floor(m / 60)
  if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago')
  return new Date(ts).toLocaleDateString([], {day: 'numeric', month: 'short'})
}
export const dayGroup = ts => {
  const a = new Date(ts).toDateString()
  return a === new Date().toDateString() ? 'Today' : a === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : 'Earlier'
}
export const fmtDateTime = ts => new Date(ts).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})

/* ---------- routing: organic scraps and expired food go to compost ---------- */
export const isExpired = l => {
  const strictDates = [l.manualDates?.expiryDate, l.manualDates?.useByDate].filter(Boolean).map(value => value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10)).sort()
  const date = strictDates[0] || l.manualDates?.bestBeforeDate || l.exp
  const normalized = date instanceof Date ? date.toISOString().slice(0, 10) : String(date || '').slice(0, 10)
  return !!normalized && normalized < dstr(0)
}
export const routeOf = l => (l.cat === 'Organic Scraps' || isExpired(l)) ? 'compost' : 'human'

/* ---------- quantity: one pool per listing, so stock is never sold and donated twice ---------- */
export const committed = (d, l) => sum(d.orders.filter(o => o.lid === l.id && o.status !== 'cancelled'), o => o.q)
export const donated = (d, l) => sum(d.donations.filter(x => x.lid === l.id && x.status !== 'rejected'), x => x.q)
export const avail = (d, l) => l.qty - committed(d, l) - donated(d, l)
export const sellable = (d, l) => l.status !== 'active' || l.distributionBlocked || l.type === 'donation' || l.type === 'compost' || l.dest === 'compost' || routeOf(l) === 'compost'
  ? 0 : Math.max(0, avail(d, l) - (l.donate ? Math.max(0, l.thr - donated(d, l)) : 0))
export const mineIds = (d, bizId) => d.listings.filter(l => l.bizId === bizId && l.status !== 'deleted').map(l => l.id)

/* ---------- reviews ---------- */
export const bizRating = (d, bizId) => {
  const r = d.reviews.filter(x => x.toBizId === bizId)
  return {n: r.length, avg: r.length ? sum(r, x => x.rating) / r.length : 0}
}

/* ---------- listing validation (used by the form and re-checked by the store) ---------- */
export const listingErrors = (f, {min = 0, hasOrders = false, wasType} = {}) => {
  const e = [], qty = +f.qty, dn = f.type === 'donation' || f.type === 'compost' || routeOf(f) === 'compost'
  if (!Number.isInteger(qty) || qty < 1) e.push('Quantity must be a whole number of at least 1')
  else if (qty < min) e.push(`Quantity cannot be below ${min}, which is already ordered or donated`)
  if (!dn) {
    if (!(+f.orig > 0)) e.push('Original price must be above 0')
    else if (!(+f.price > 0) || +f.price >= +f.orig) e.push('Surplus price must be above 0 and below the original price')
    if (f.donate && (!Number.isInteger(+f.thr) || +f.thr < 0 || +f.thr > qty)) e.push('Donation threshold must be between 0 and the quantity')
  }
  if (wasType === 'sale' && dn && hasOrders) e.push('This listing already has orders, so it cannot become a donation or compost collection')
  if (f.cat !== 'Organic Scraps' && !f.mfg) e.push('Manufacturing date required')
  if (f.mfg) {
    if (f.mfg > dstr(0)) e.push('Manufacturing date cannot be in the future')
    else if (f.exp && f.mfg > f.exp) e.push('Manufacturing date must be before the best-before date')
  }
  return e
}

/* Rules-based assessment. Human, food-donation and compost destinations only. */
export const assess = f => {
  const why = []
  if (!f.name.trim()) why.push('Product name required')
  if (!f.exp) why.push('Best-before or use-by date required')
  if (routeOf(f) === 'compost') {
    return {
      st: why.length ? 'Blocked' : 'Compost route', route: 'compost', why,
      note: f.cat === 'Organic Scraps'
        ? 'Organic scraps are routed to compost facilities, not the food marketplace.'
        : 'This food is past its date. It cannot be sold or given to people and goes to compost facilities only. Remove packaging first.',
      dest: [['Human consumption', 'Not eligible'], ['Food donation', 'Not eligible'], ['Compost', 'Facility acceptance required']]
    }
  }
  if (f.exp && f.exp < dstr(0)) why.push('Date has passed')
  if (!f.handled) why.push('Storage and handling not confirmed')
  if (!f.clean) why.push('Contamination or pest exposure not ruled out')
  const rev = f.cat === 'Meals' && f.store === 'Room temp'
  if (rev) why.push('Prepared meal at room temperature needs human review')
  const bl = why.length > (rev ? 1 : 0)
  return {
    st: bl ? 'Blocked' : rev ? 'Review required' : 'Approved', route: 'human', why, note: '',
    dest: [['Human consumption', bl ? 'Not eligible' : 'Potentially eligible'], ['Food donation', bl ? 'Not eligible' : 'Depends on organization requirements'], ['Compost', 'Not applicable']]
  }
}

/* ---------- organization matching ---------- */
export const matchOrg = (u, x) => u.role === 'org'
  && u.profile.type !== 'Compost Facility'
  && x.dest !== 'compost'
  && u.profile.cats.includes(x.cat) && x.q >= u.profile.min
export const feed = (d, u) => {
  const blocked = new Set(d.listings.filter(listing => listing.distributionBlocked || routeOf(listing) === 'compost').map(listing => listing.id))
  return d.donations.filter(x => x.status === 'offered' && !blocked.has(x.lid) && !(x.rejections || []).some(r => r.orgId === u.id) && matchOrg(u, x))
}

const dist = id => Math.round((1 + [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 40 / 10) * 10) / 10
export const distOf = dist

/* ---------- donation dispatch tracking ----------
   A scheduled donation is packed, then dispatched by the business; the organization tracks it live. */
export const DON_FLOW = ['offered', 'accepted', 'scheduled', 'packed', 'dispatched', 'collected']
export const DISPATCH_STEP = {scheduled: 'packed', packed: 'dispatched'}
export const donStage = x => x.status === 'scheduled' && x.dispatch ? x.dispatch : ['collected', 'discrepancy'].includes(x.status) ? 'collected' : x.status
export const donLabel = s => ({dispatched: 'on the way', collected: 'collected'}[s] || s)
