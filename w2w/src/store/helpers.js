import {rid} from '../lib/domain'
import {apiRequest} from '../lib/api'
import toast from 'react-hot-toast'

/* Shared helpers for the store slices */
export const find = (d, k, id) => d[k].find(x => x.id === id)
export const note = (d, uid, kind, title, text, to) => d.notifs.unshift({id: rid(), uid, kind, title, text, to, ts: Date.now(), read: false})
export const OPEN_DON = ['offered', 'accepted', 'scheduled']

export function persistMutation(get, path, method, body) {
  apiRequest(path, {method, body})
    .then(() => get().refreshBackend())
    .catch(async error => {
      toast.error(error.message)
      try { await get().refreshBackend() }
      catch (refreshError) { toast.error(refreshError.message) }
    })
}

export async function persistMutationAndRefresh(get, path, method, body) {
  try {
    await apiRequest(path, {method, body})
    await get().refreshBackend()
    return ''
  } catch (error) {
    return error.message
  }
}
