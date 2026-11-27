import {useState} from 'react'
import toast from 'react-hot-toast'
import {Minus, Plus, Store, Bike, MapPin, BadgeCheck, Star} from 'lucide-react'
import {useStore} from '../../store/useStore'
import {sellable, off, FEE, bizRating} from '../../lib/domain'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import {Pill} from '../../components/ui/Card'
import ProfileLink from '../profile/ProfileLink'
import ListingImage from '../../components/listings/ListingImage'
import {dateInputValue, listingExpiry} from '../../lib/listingDates'
export default function ProductModal({l, onClose}) {
  const {db, reserve} = useStore(), [q, setQ] = useState(1), [pay, setPay] = useState('eSewa'), [mode, setMode] = useState('pickup'), [addr, setAddr] = useState('')
  const [saving, setSaving] = useState(false)
  if (!l) return <Modal open={false}/>
  const m = sellable(db, l), rt = bizRating(db, l.bizId)
  const submit = async () => {
    setSaving(true)
    try {
      const error = await reserve(l, q, pay, mode, addr)
      if (error) toast.error(error)
      else {toast.success('Reserved. Track it in My Orders'); onClose()}
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }
  const manual = l.manualDates || {}, photos = l.productImages || []
  return <Modal open onClose={onClose}><div className="product-gallery">{photos.length ? photos.map((image, index) => <img key={image.publicId || image.url} src={image.url} alt={`${l.name} product ${index + 1}`} loading="lazy"/>) : <ListingImage listing={l} className="thumb product-thumb"/>}</div><h3>{l.name}</h3><p className="mut row"><BadgeCheck size={14}/><ProfileLink id={l.bizId}>{l.biz}</ProfileLink> · <MapPin size={14}/>{l.dist} km{rt.n > 0 && <> · <Star size={13} fill="#b7791f" color="#b7791f"/>{rt.avg.toFixed(1)} ({rt.n})</>}</p>
    <p><b>NPR {l.price}</b> <s className="mut">NPR {l.orig}</s> <Pill>{off(l)}% OFF</Pill></p><p>{m} {l.unit} left · Pickup today {l.pick}</p><p>Allergens: {l.allergens || 'none declared'}. Preferences cannot guarantee freedom from cross-contact.</p>
    <p>MFD {dateInputValue(manual.manufacturingDate || l.mfg) || '—'} · EXP {dateInputValue(manual.expiryDate) || '—'} · Best before {dateInputValue(manual.bestBeforeDate) || '—'} · Use by {dateInputValue(manual.useByDate) || '—'} · Applicable date {dateInputValue(listingExpiry(manual) || l.exp) || '—'} · {l.store}</p>
    {l.labelData && <details><summary>Product label details</summary><p>{l.labelData.productName || l.name}</p><p>Ingredients: {(l.labelData.ingredients || []).join(', ') || 'Not detected'}</p><p>Label MFD {dateInputValue(l.labelData.manufacturingDate) || '—'} · EXP {dateInputValue(l.labelData.expiryDate) || '—'} · Best Before {dateInputValue(l.labelData.bestBeforeDate) || '—'} · Use By {dateInputValue(l.labelData.useByDate) || '—'}</p><p>Batch: {l.labelData.batchNumber || '—'} · Net weight: {l.labelData.netWeight || '—'}</p><p>Storage: {l.labelData.storageInstructions || '—'}</p></details>}
    {l.aiInspection && <div className="warn">Visual assessment: {l.aiInspection.riskLevel}. {l.aiInspection.observations?.join(' ')} This is not a food-safety certification.</div>}
    <div className="product-evidence">{l.foodConditionImage?.url && <figure><img src={l.foodConditionImage.url} alt="Separate food condition evidence"/><figcaption>Food condition evidence</figcaption></figure>}{l.labelImage?.url && <figure><img src={l.labelImage.url} alt="Separate product label"/><figcaption>Product label</figcaption></figure>}</div>
    <div className="row"><Button variant="ghost" aria-label="Decrease quantity" onClick={() => setQ(Math.max(1, q - 1))}><Minus size={14}/></Button><b>{q}</b><Button variant="ghost" aria-label="Increase quantity" onClick={() => setQ(Math.min(m, q + 1))}><Plus size={14}/></Button><select style={{width: 'auto'}} aria-label="Payment method" value={pay} onChange={e => setPay(e.target.value)}>{['eSewa', 'Khalti', 'Fonepay', 'Cash at pickup'].map(x => <option key={x}>{x}</option>)}</select></div>
    <div className="row" style={{margin: '8px 0'}}><Button variant={mode === 'pickup' ? 'primary' : 'ghost'} icon={Store} onClick={() => setMode('pickup')}>Pickup</Button><Button variant={mode === 'delivery' ? 'primary' : 'ghost'} icon={Bike} onClick={() => setMode('delivery')}>Delivery +NPR {FEE}</Button></div>
    {mode === 'delivery' && <input placeholder="Delivery address *" aria-label="Delivery address" value={addr} onChange={e => setAddr(e.target.value)}/>}
    <Button disabled={m < 1 || saving} onClick={submit}>{saving ? 'Reserving…' : `Reserve · NPR ${q * l.price + (mode === 'delivery' ? FEE : 0)}`}</Button></Modal>
}
