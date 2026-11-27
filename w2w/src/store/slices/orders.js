import {sellable, NEXT} from '../../lib/domain'
import {find, persistMutationAndRefresh} from '../helpers'

export const createOrdersSlice = ({get, as}) => ({
    reserve: async (l, q, pay, mode, addr) => {
      const u = as('customer'); if (!u) return 'Sign in as a customer to order'
      const d0 = get().db, cur = find(d0, 'listings', l.id), m = cur ? sellable(d0, cur) : 0
      if (!Number.isInteger(q) || q < 1) return 'Quantity must be at least 1'
      if (q > m) return m ? 'Only ' + m + ' left' : 'This item is no longer available'
      if (mode === 'delivery' && !addr.trim()) return 'Enter a delivery address'
      return persistMutationAndRefresh(get, '/orders', 'POST', {lid: cur.id, q, pay, mode, addr})
    },
    step: async id => {
      const u = as('business'), d0 = get().db, o = find(d0, 'orders', id), l = o && find(d0, 'listings', o.lid)
      if (!l || l.bizId !== u?.id) return 'Order not found'
      const nx = o.mode === 'delivery' && o.status === 'ready' ? 'out for delivery' : NEXT[o.status]
      if (!nx) return 'This order cannot move to the next step'
      return persistMutationAndRefresh(get, `/orders/${encodeURIComponent(id)}`, 'PATCH', {action: 'advance'})
    },
    verify: async (id, c) => {
      const u = as('business'), d0 = get().db, o = find(d0, 'orders', id), l = o && find(d0, 'listings', o.lid)
      if (!l || l.bizId !== u?.id) return 'Order not found'
      if (!['ready', 'out for delivery'].includes(o.status)) return 'This order is not ready for handover'
      if (o.code !== c.trim()) return 'Wrong code'
      return persistMutationAndRefresh(get, `/orders/${encodeURIComponent(id)}`, 'PATCH', {action: 'verify', code: c.trim()})
    },
    cancel: async id => {
      const u = as('customer'), o = u && find(get().db, 'orders', id)
      if (!o || o.custId !== u.id || !['reserved', 'confirmed'].includes(o.status)) return 'This order cannot be cancelled'
      return persistMutationAndRefresh(get, `/orders/${encodeURIComponent(id)}`, 'PATCH', {action: 'cancel'})
    },

})
