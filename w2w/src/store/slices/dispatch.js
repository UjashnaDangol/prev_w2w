import {DISPATCH_STEP} from '../../lib/domain'
import {find, persistMutationAndRefresh} from '../helpers'

/* Order progress advances locally; donation progress is derived from its persisted dispatch time. */
export const createDispatchSlice = ({get, mut, as}) => ({
  /* Delivery simulation for orders. */
  tick: () => mut(d => {
    d.orders.forEach(o => {if (o.status === 'out for delivery' && (o.prog || 0) < 100) o.prog = Math.min(100, (o.prog || 0) + 10)})
  }),

  /* business: scheduled -> packed -> dispatched */
  advanceDonation: async id => {
    const u = as('business'), x = u && find(get().db, 'donations', id)
    if (!x || x.bizId !== u.id || x.status !== 'scheduled' || x.verified) return 'This donation cannot be dispatched right now'
    const nx = DISPATCH_STEP[x.dispatch || 'scheduled']
    if (!nx) return 'Already dispatched'
    return persistMutationAndRefresh(get, `/donations/${encodeURIComponent(id)}`, 'PATCH', {action: 'dispatch'})
  }
})
