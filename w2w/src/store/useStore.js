import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import {seed} from '../lib/seed'
import {createAccountsSlice} from './slices/accounts'
import {createNotificationsSlice} from './slices/notifications'
import {createListingsSlice} from './slices/listings'
import {createOrdersSlice} from './slices/orders'
import {createDispatchSlice} from './slices/dispatch'
import {createReviewsSlice} from './slices/reviews'
import {createDonationsSlice} from './slices/donations'
import {createProfileSlice} from './slices/profile'
import {createCompostSlice} from './slices/compost'

/* One persisted store. Each slice owns the actions of one area and receives the same helpers:
   mut(fn)  edit a copy of db and save it      me()  signed-in user      as(role)  signed-in user if they have that role */
export const useStore = create(persist((set, get) => {
  const mut = f => set(s => {const db = structuredClone(s.db); f(db); return {db}})
  const me = () => get().users.find(u => u.id === get().session) || null
  const as = role => { const u = me(); return u && u.role === role ? u : null }
  const ctx = {set, get, mut, me, as}
  return {
    users: [], session: null, db: seed(),
    ...createAccountsSlice(ctx),
    ...createNotificationsSlice(ctx),
    ...createListingsSlice(ctx),
    ...createOrdersSlice(ctx),
    ...createDispatchSlice(ctx),
    ...createReviewsSlice(ctx),
    ...createDonationsSlice(ctx),
    ...createProfileSlice(ctx),
    ...createCompostSlice(ctx)
  }
}, {name: 'w2w-store-v2', version: 2}))

export const useMe = () => useStore(s => s.users.find(u => u.id === s.session) || null)
