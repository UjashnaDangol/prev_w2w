import {useState} from 'react'
import {AnimatePresence} from 'framer-motion'
import toast from 'react-hot-toast'
import {Plus, Pause, Play, Trash2, Pencil, HeartHandshake, Recycle, ShieldCheck} from 'lucide-react'
import {useStore, useMe} from '../../store/useStore'
import {CAT_ICON, avail, donated, sum, isExpired, routeOf, LIVE} from '../../lib/domain'
import Page from '../../components/ui/Page'
import Button from '../../components/ui/Button'
import NumInput from '../../components/ui/NumInput'
import ConfirmModal from '../../components/ui/ConfirmModal'
import {Card, Pill, Empty} from '../../components/ui/Card'
import ListingForm from './ListingForm'
import ProfileLink from '../profile/ProfileLink'
import ListingImage from '../../components/listings/ListingImage'
import {dateInputValue, listingExpiry} from '../../lib/listingDates'

export default function Listings() {
  const me = useMe(), {db, setStatus, offer, deleteListing, reviewListing} = useStore()
  const [fm, setFm] = useState({open: false, l: null, k: 0}), [q, setQ] = useState({}), [del, setDel] = useState(null), [reviewNotes, setReviewNotes] = useState({}), [reviewBusy, setReviewBusy] = useState({})
  const mine = db.listings.filter(l => l.bizId === me.id && l.status !== 'deleted')
  const openForm = l => setFm(s => ({open: true, l, k: s.k + 1}))
  const approveReview = async id => {
    setReviewBusy(state => ({...state, [id]: true}))
    try {
      const error = await reviewListing(id, reviewNotes[id] || '')
      error ? toast.error(error) : toast.success('Manual review saved; distribution is unblocked')
    } finally {
      setReviewBusy(state => ({...state, [id]: false}))
    }
  }
  return <Page title="My Listings" action={<Button icon={Plus} onClick={() => openForm(null)}>Create listing</Button>}>
    <ListingForm key={fm.k} open={fm.open} listing={fm.l} onClose={() => setFm(s => ({...s, open: false}))}/>
    <ConfirmModal open={!!del} danger title="Delete this listing?" confirmLabel="Delete listing" text={del ? `“${del.name}” will be removed from the marketplace. Past orders, donations, and compost collection records stay in your history.` : ''}
      onClose={() => setDel(null)} onConfirm={() => {const e = deleteListing(del.id); e ? toast.error(e) : toast.success('Listing deleted'); setDel(null)}}/>
    {!mine.length && <Empty text="No listings yet. Create your first surplus listing."/>}
    <AnimatePresence>{mine.map(l => {
      const I = CAT_ICON[l.cat], os = db.orders.filter(o => o.lid === l.id), R = sum(os.filter(o => LIVE.includes(o.status)), o => o.q), S = sum(os.filter(o => o.status === 'completed'), o => o.q), exp = isExpired(l), compost = l.dest === 'compost' || routeOf(l) === 'compost', cc = (db.compostCollections || []).find(x => x.id === l.id)
      const dates = l.manualDates || {}, mfd = dateInputValue(dates.manufacturingDate || l.mfg), expiry = listingExpiry(dates) || l.exp
      return <Card key={l.id}><div className="row"><ListingImage listing={l} className="listing-mini-image"/><I size={20} color="#1b7a43"/><b>{l.name}</b><Pill c={l.status === 'active' ? '' : 'a'}>{l.status}</Pill>{l.distributionBlocked && <Pill c="r">manual review required</Pill>}<Pill>{compost ? 'compost collection' : l.type}</Pill>{exp && <Pill c="r">expired</Pill>}{compost && <Pill><Recycle size={11}/> compost route</Pill>}<small className="mut">{mfd && `MFD ${mfd} · `}{expiry && `Date ${dateInputValue(expiry)}`}</small></div>
        {!compost && <p>{l.type === 'sale' && <>NPR {l.price} <s className="mut">{l.orig}</s> · </>}Total {l.qty} · <b>Available {avail(db, l)}</b> · Reserved {R} · Sold {S} · Donated {donated(db, l)}</p>}
        {compost && <small className="mut">{exp ? 'Past its date: it can only be collected by a compost facility.' : 'Organic scraps go to compost facilities only.'}</small>}
        {compost && <p className="row" style={{marginTop: 6}}>Collection status <Pill>{cc?.compostStatus || 'available'}</Pill>{cc?.compostOrg && <>· <ProfileLink id={cc.compostOrgId}>{cc.compostOrg}</ProfileLink></>}{cc?.compostSlot && <span>· {cc.compostSlot}</span>}</p>}
        {l.donate && l.type === 'sale' && !compost && <small className="mut">Donation threshold {l.thr}: held back from customers until donated</small>}
        {l.distributionBlocked && <div className="verify">
          <b>Distribution blocked pending manual review</b>
          <small className="mut">Inspect the food in person and verify label dates. This action records your review and allows distribution.</small>
          <textarea aria-label={`Manual review notes for ${l.name}`} placeholder="Describe the physical and date checks (at least 8 characters)" value={reviewNotes[l.id] || ''} disabled={!!reviewBusy[l.id]} onChange={event => setReviewNotes(state => ({...state, [l.id]: event.target.value}))}/>
          <Button icon={ShieldCheck} disabled={!!reviewBusy[l.id]} onClick={() => approveReview(l.id)}>{reviewBusy[l.id] ? 'Saving review…' : 'Approve after manual review'}</Button>
        </div>}
        <div className="row" style={{marginTop: 8}}>
          <Button variant="ghost" icon={Pencil} onClick={() => openForm(l)}>Edit</Button>
          <Button variant="ghost" icon={l.status === 'active' ? Pause : Play} onClick={() => setStatus(l.id, l.status === 'active' ? 'paused' : 'active')}>{l.status === 'active' ? 'Pause' : 'Resume'}</Button>
          <Button variant="danger" icon={Trash2} onClick={() => setDel(l)}>Delete</Button>
          {!compost && <><NumInput style={{width: 90}} placeholder="Qty" aria-label={`Donation quantity for ${l.name}`} value={q[l.id] || ''} onChange={v => setQ({...q, [l.id]: v})}/>
            <Button icon={HeartHandshake} disabled={l.distributionBlocked} onClick={() => {const e = offer(l, +q[l.id], 'Today, 6 PM'); e ? toast.error(e) : toast.success('Offered to matching organizations'); if (!e) setQ({...q, [l.id]: ''})}}>Offer donation</Button></>}
        </div></Card>})}</AnimatePresence></Page>
}
