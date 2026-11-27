import {persistMutationAndRefresh} from '../helpers'

const isCompostFacility = user => user?.profile?.type === 'Compost Facility'

export const createCompostSlice = ({get, as}) => ({
  claimCompostCollection: id => {
    if (!isCompostFacility(as('org'))) return Promise.resolve('Only compost facilities can claim collections')
    return persistMutationAndRefresh(get, `/compost-collections/${encodeURIComponent(id)}`, 'PATCH', {action: 'claim'})
  },
  scheduleCompostCollection: (id, slot) => {
    if (!isCompostFacility(as('org'))) return Promise.resolve('Only compost facilities can schedule collections')
    return persistMutationAndRefresh(get, `/compost-collections/${encodeURIComponent(id)}`, 'PATCH', {action: 'schedule', slot})
  },
  completeCompostCollection: id => {
    if (!isCompostFacility(as('org'))) return Promise.resolve('Only compost facilities can complete collections')
    return persistMutationAndRefresh(get, `/compost-collections/${encodeURIComponent(id)}`, 'PATCH', {action: 'collect'})
  }
})
