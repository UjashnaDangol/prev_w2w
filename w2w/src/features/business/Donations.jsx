import {useState} from 'react'
import {AnimatePresence} from 'framer-motion'
import toast from 'react-hot-toast'
import {BadgeCheck, Recycle, Trash2, CalendarCheck, Package, Truck} from 'lucide-react'
import {useStore, useMe} from '../../store/useStore'
import Page from '../../components/ui/Page'
import Button from '../../components/ui/Button'
import ConfirmModal from '../../components/ui/ConfirmModal'
import Stars from '../../components/ui/Stars'
import {Card, Pill, Empty} from '../../components/ui/Card'
import DonationTracker from '../../components/orders/DonationTracker'
import ProfileLink from '../profile/ProfileLink'
import {donLabel, donStage} from '../../lib/domain'
import ListingImage from '../../components/listings/ListingImage'
export default function Donations() {
  const me = useMe(), {db, resolve, advanceDonation, deleteDonation, schedule} = useStore(), ds = db.donations.filter(d => d.bizId === me.id && d.dest !== 'compost').reverse()
  const [deleteTarget, setDeleteTarget] = useState(null), [busy, setBusy] = useState({}), [slots, setSlots] = useState({}), [collectionModes, setCollectionModes] = useState({})
  const run = async (id, action, success) => {
    setBusy(state => ({...state, [id]: true}))
    try {
      const error = await action()
      error ? toast.error(error) : toast.success(success)
      return error
    } finally {
      setBusy(state => ({...state, [id]: false}))
    }
  }
  const confirmDelete = () => {
    if (!deleteTarget) return
    run(deleteTarget.id, () => deleteDonation(deleteTarget.id), 'Declined donation deleted')
      .then(error => {if (!error) setDeleteTarget(null)})
  }
  return <Page title="Donations">{!ds.length && <Empty text="No donations yet. Offer one from My Listings."/>}
    <ConfirmModal open={!!deleteTarget} danger title="Delete declined donation?" confirmLabel={busy[deleteTarget?.id] ? 'Deleting…' : 'Delete donation'} text={deleteTarget ? `${deleteTarget.name} and its rejection history will be removed from your donations.` : ''} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete}/>
    <AnimatePresence>{ds.map(d => {const rv = db.reviews.find(r => r.kind === 'donation' && r.refId === d.id), listing = db.listings.find(item => item.id === d.lid)
      return <Card key={d.id}><div className="row"><ListingImage listing={listing} className="listing-mini-image"/><b>{d.name}</b><span>{d.q} {d.unit}</span>{d.dest === 'compost' && <Pill><Recycle size={11}/> compost</Pill>}<Pill c={d.status === 'rejected' || d.status === 'discrepancy' ? 'r' : ''}>{donLabel(donStage(d))}</Pill></div>
        {d.org && <small className="mut">Organization: <ProfileLink id={d.orgId}>{d.org}</ProfileLink></small>}
        {d.status !== 'rejected' && <DonationTracker x={d}/>}
        {d.status === 'accepted' && <>
          <div className="row" style={{marginTop: 8}}>
            <select aria-label={`Collection method for ${d.name}`} value={collectionModes[d.id] || 'pickup'} disabled={!!busy[d.id]} onChange={e => setCollectionModes(state => ({...state, [d.id]: e.target.value}))}><option value="pickup">Organization pickup from business</option><option value="delivery">Business delivery to organization</option></select>
            <select aria-label={`Collection slot for ${d.name}`} value={slots[d.id] || '4 PM – 5 PM'} disabled={!!busy[d.id]} onChange={e => setSlots(state => ({...state, [d.id]: e.target.value}))}>{['4 PM – 5 PM', '5 PM – 6 PM', 'Tomorrow 9 AM'].map(s => <option key={s}>{s}</option>)}</select>
            <Button icon={CalendarCheck} disabled={!!busy[d.id]} onClick={() => run(d.id, () => schedule(d.id, slots[d.id] || '4 PM – 5 PM', collectionModes[d.id] || 'pickup'), 'Collection scheduled')}>{busy[d.id] ? 'Saving…' : 'Schedule collection'}</Button>
          </div>
          <small className="mut">The organization can also choose the mode and schedule from Collections.</small>
        </>}
        {d.status === 'scheduled' && d.collectionMode === 'delivery' && !d.verified && (!d.dispatch || d.dispatch === 'packed') && <Button icon={d.dispatch ? Truck : Package} disabled={!!busy[d.id]} onClick={() => run(d.id, () => advanceDonation(d.id), d.dispatch ? 'Donation is on the way' : 'Donation marked packed')}>{busy[d.id] ? 'Saving…' : d.dispatch ? 'Mark on the way' : 'Mark packed'}</Button>}
        {d.status === 'scheduled' && <p>Slot {d.slot} · {d.collectionMode === 'delivery' ? 'Business delivery' : 'Organization pickup'}{d.collectionAddress ? ` · ${d.collectionAddress}` : ''}<br/>Handover code <span className="code">{d.code}</span><br/>{d.verified ? <Pill><BadgeCheck size={12}/> verified by organization</Pill> : <small className="mut">Share this code only when the organization arrives for collection.</small>}</p>}
        {d.status === 'offered' && !!d.rejections?.length && <small className="mut">Declined by {d.rejections.map(r => `${r.org} (${r.reason})`).join('; ')}. Still open to other organizations.</small>}
        {d.status === 'rejected' && <p style={{color: 'var(--rd)'}}>Declined: {d.rejections.map(r => `${r.org} (${r.reason})`).join('; ')}</p>}
        {d.status === 'rejected' && <Button variant="danger" icon={Trash2} onClick={() => setDeleteTarget(d)}>Delete declined donation</Button>}
        {d.status === 'discrepancy' && <p>Organization recorded {d.act} of {d.q}. <Button variant="ghost" disabled={!!busy[d.id]} onClick={() => run(d.id, () => resolve(d.id), 'Recorded quantity accepted')}>{busy[d.id] ? 'Saving…' : 'Accept recorded quantity'}</Button></p>}
        {d.status === 'collected' && (rv ? <div className="rv"><div className="row"><b>Review from {rv.from}</b><Stars value={rv.rating} size={15}/></div>{rv.text && <p>{rv.text}</p>}</div> : <small className="mut">Waiting for the organization's review</small>)}</Card>})}</AnimatePresence></Page>
}
