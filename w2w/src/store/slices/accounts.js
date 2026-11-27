import {normEmail, validateSignup} from '../../lib/auth'
import {apiRequest, saveToken, clearToken, getToken} from '../../lib/api'
import {seed} from '../../lib/seed'

export const createAccountsSlice = ({set, get, mut, me, as}) => {
  let bootstrapRevision = 0
  return ({
    register: async f => {
      const errors = validateSignup(f, get().users)
      if (Object.keys(errors).length) return {errors}
      try {
        const result = await apiRequest('/auth/register', {method: 'POST', body: f})
        await beginSession(result, get)
        return {ok: true, role: result.user.role}
      } catch (e) { return {error: e.message} }
    },
    login: async (email, pw) => {
      try {
        const result = await apiRequest('/auth/login', {method: 'POST', body: {email: normEmail(email), password: pw}})
        await beginSession(result, get)
        return {ok: true, role: result.user.role}
      } catch (e) { return {error: e.message} }
    },
    refreshBackend: async () => {
      const revision = ++bootstrapRevision
      const {user, users, db} = await apiRequest('/bootstrap')
      if (revision === bootstrapRevision) {
        const previousProgress = new Map(get().db.orders.map(order => [order.id, order]))
        const orders = db.orders.map(order => {
          const previous = previousProgress.get(order.id)
          return previous?.status === 'out for delivery' && order.status === 'out for delivery'
            ? {...order, prog: Math.max(previous.prog || 0, order.prog || 0)}
            : order
        })
        set({users, session: user.id, db: {...db, orders}})
      }
      return user
    },
    resumeSession: async () => {
      if (!getToken()) {
        set({session: null, users: [], db: seed()})
        return
      }
      try { await get().refreshBackend() }
      catch (e) {
        clearToken()
        set({session: null, users: [], db: seed()})
        throw e
      }
    },
    logout: () => {clearToken(); set({session: null, users: [], db: seed()})},

  })
}

async function beginSession({token}, get) {
  saveToken(token)
  try {
    await get().refreshBackend()
  } catch (e) {
    clearToken()
    throw e
  }
}
