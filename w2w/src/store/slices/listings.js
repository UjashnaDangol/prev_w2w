import {avail, committed, donated, listingErrors, assess, distOf, LIVE} from '../../lib/domain'
import {find, OPEN_DON, persistMutation} from '../helpers'
import {apiRequest} from '../../lib/api'

export const createListingsSlice = ({set, get, mut, me, as}) => ({
    addListing: async f => {
      const u = as('business'); if (!u) return 'Only businesses can create listings'
      const a = assess(f), errs = [...a.why, ...listingErrors(f)]
      if (errs.length || !['Approved', 'Compost route'].includes(a.st)) return errs[0] || 'This listing cannot be published yet'
      const compost = a.route === 'compost'
      try {
        const {item} = await apiRequest('/listings', {method: 'POST', body: {...f, type: compost ? 'compost' : f.type, dest: a.route}})
        mut(d => {
          d.compostCollections ||= []
          d.listings.unshift(item)
          if (compost) d.compostCollections.unshift(item)
        })
        return ''
      } catch (error) {
        return error.message
      }
    },
    editListing: async (id, f) => {
      const u = as('business'), l = u && find(get().db, 'listings', id)
      if (!l || l.bizId !== u.id || l.status === 'deleted') return 'You can only edit your own listings'
      const a = assess(f), min = committed(get().db, l) + donated(get().db, l)
      const hasOrders = get().db.orders.some(o => o.lid === id && o.status !== 'cancelled')
      const errs = [...a.why, ...listingErrors(f, {min, hasOrders, wasType: l.type})]
      if (errs.length || !['Approved', 'Compost route'].includes(a.st)) return errs[0] || 'These changes cannot be saved yet'
      const compost = a.route === 'compost'
      const previous = structuredClone(l)
      mut(d => {
        d.compostCollections ||= []
        const listing = find(d, 'listings', id)
        Object.assign(listing, {...f, name: f.name.trim(), type: compost ? 'compost' : f.type, dest: a.route})
        const index = d.compostCollections.findIndex(item => item.id === id)
        if (compost) {
          const collection = {...listing, compostStatus: listing.compostStatus || 'available'}
          if (index >= 0) d.compostCollections[index] = collection
          else d.compostCollections.unshift(collection)
        } else if (index >= 0) d.compostCollections.splice(index, 1)
      })
      try {
        const {item, cleanupWarnings = []} = await apiRequest(`/listings/${encodeURIComponent(id)}`, {method: 'PATCH', body: {...f, type: compost ? 'compost' : f.type, dest: a.route}})
        mut(d => {
          Object.assign(find(d, 'listings', id), item)
          const index = d.compostCollections.findIndex(row => row.id === id)
          if (item.dest === 'compost') {
            if (index >= 0) d.compostCollections[index] = item
            else d.compostCollections.unshift(item)
          } else if (index >= 0) d.compostCollections.splice(index, 1)
        })
        return cleanupWarnings.length ? {warning: cleanupWarnings.join(' ')} : ''
      } catch (error) {
        mut(d => {
          Object.assign(find(d, 'listings', id), previous)
          const index = d.compostCollections.findIndex(row => row.id === id)
          if (previous.dest === 'compost') {
            if (index >= 0) d.compostCollections[index] = previous
            else d.compostCollections.unshift(previous)
          } else if (index >= 0) d.compostCollections.splice(index, 1)
        })
        return error.message
      }
    },
    deleteListing: id => {
      const u = as('business'), d0 = get().db, l = u && find(d0, 'listings', id)
      if (!l || l.bizId !== u.id) return 'You can only delete your own listings'
      if (d0.orders.some(o => o.lid === id && LIVE.includes(o.status))) return 'This listing has orders in progress. Finish or cancel them first.'
      if (d0.donations.some(x => x.lid === id && OPEN_DON.includes(x.status))) return 'This listing has an open donation. Finish it first.'
      mut(d => {find(d, 'listings', id).status = 'deleted'})
      persistMutation(get, `/listings/${encodeURIComponent(id)}`, 'DELETE')
      return ''
    },
    setStatus: (id, st) => {
      const u = as('business'), l = u && find(get().db, 'listings', id)
      if (!l || l.bizId !== u.id || !['active', 'paused'].includes(st) || l.status === 'deleted') return
      mut(d => {find(d, 'listings', id).status = st})
      persistMutation(get, `/listings/${encodeURIComponent(id)}/status`, 'PATCH', {status: st})
    },
    reviewListing: async (id, note) => {
      const u = as('business'), l = u && find(get().db, 'listings', id)
      if (!l || l.bizId !== u.id) return 'You can only review your own listings'
      try {
        const {item} = await apiRequest(`/listings/${encodeURIComponent(id)}/review`, {method: 'PATCH', body: {note}})
        mut(d => {Object.assign(find(d, 'listings', id), item)})
        return ''
      } catch (error) {
        return error.message
      }
    },
    fav: id => {const u = as('customer'); if (u) {mut(d => {const a = d.favs[u.id] ||= [], i = a.indexOf(id); i < 0 ? a.push(id) : a.splice(i, 1)}); persistMutation(get, `/favorites/${encodeURIComponent(id)}`, 'PUT')}},

})
