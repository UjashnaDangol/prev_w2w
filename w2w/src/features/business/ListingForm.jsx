import {useRef, useState} from 'react'
import toast from 'react-hot-toast'
import {ShieldCheck, ShieldAlert, Recycle, Trash2, ScanLine} from 'lucide-react'
import {useStore} from '../../store/useStore'
import {CATS, assess, dstr, listingErrors} from '../../lib/domain'
import {apiRequest, uploadFiles} from '../../lib/api'
import {compareListingDates, dateInputValue, listingExpiry} from '../../lib/listingDates'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import NumInput from '../../components/ui/NumInput'
import {Field} from '../../components/ui/Field'
import {Pill} from '../../components/ui/Card'

const blank = {
  name: '', cat: 'Bakery', type: 'sale', qty: '10', unit: 'pcs', orig: '100', price: '60',
  manualDates: {manufacturingDate: '', expiryDate: dstr(1), bestBeforeDate: '', useByDate: ''},
  store: 'Room temp', pick: '4 PM – 7 PM', allergens: '', donate: true, thr: '3', handled: false, clean: false
}
const emptyLabel = {productName: '', ingredients: [], manufacturingDate: '', expiryDate: '', bestBeforeDate: '', useByDate: '', batchNumber: '', storageInstructions: '', netWeight: '', extractedText: '', dateEvidence: {}, ocrStatus: '', ocrMessage: '', interpretationStatus: ''}
const dateFields = ['manufacturingDate', 'expiryDate', 'bestBeforeDate', 'useByDate']

function toForm(listing) {
  const saved = listing.manualDates || {}
  const manualDates = {
    manufacturingDate: dateInputValue(saved.manufacturingDate || listing.mfg),
    expiryDate: dateInputValue(saved.expiryDate || (!saved.bestBeforeDate && !saved.useByDate ? listing.exp : '')),
    bestBeforeDate: dateInputValue(saved.bestBeforeDate),
    useByDate: dateInputValue(saved.useByDate)
  }
  return {
    ...blank,
    ...listing,
    qty: String(listing.qty),
    orig: String(listing.orig || ''),
    price: String(listing.price || ''),
    thr: String(listing.thr ?? 0),
    manualDates,
    handled: true,
    clean: true
  }
}

function UploadStatus({busy, progress, text}) {
  if (!busy) return null
  return <div className="upload-progress" role="status"><ScanLine size={16}/><span>{text}</span><b>{progress}%</b><div><i style={{width: `${progress}%`}}/></div></div>
}

function ImagePreview({image, label, onRemove}) {
  return <figure className="upload-preview">
    <img src={image.url} alt={label}/>
    <figcaption>{label}</figcaption>
    <button type="button" aria-label={`Remove ${label}`} onClick={onRemove}><Trash2 size={15}/></button>
  </figure>
}

export default function ListingForm({open, onClose, listing}) {
  const {addListing, editListing, db} = useStore(), edit = !!listing
  const [form, setForm] = useState(() => edit ? toForm(listing) : blank)
  const [media, setMedia] = useState(() => ({
    productImages: listing?.productImages?.map(image => image.toObject ? image.toObject() : image) || [],
    foodConditionImage: listing?.foodConditionImage || null,
    labelImage: listing?.labelImage || null
  }))
  const [labelData, setLabelData] = useState(() => ({...emptyLabel, ...(listing?.labelData || {})}))
  const [aiInspection, setAiInspection] = useState(listing?.aiInspection || null)
  const [uploading, setUploading] = useState({})
  const [progress, setProgress] = useState({})
  const [confirmDateReview, setConfirmDateReview] = useState(false)
  const [saving, setSaving] = useState(false)
  const originalIds = useRef(new Set([
    ...(listing?.productImages || []).map(image => image.publicId),
    listing?.foodConditionImage?.publicId,
    listing?.labelImage?.publicId
  ].filter(Boolean)))
  const pendingIds = useRef(new Set())
  const saved = useRef(false)
  const set = (key, value) => setForm(previous => ({...previous, [key]: value}))
  const setManualDate = (key, value) => setForm(previous => ({...previous, manualDates: {...previous.manualDates, [key]: value}}))
  const setBusy = (key, value, percent = 0) => {
    setUploading(previous => ({...previous, [key]: value}))
    setProgress(previous => ({...previous, [key]: percent}))
  }
  const discardPending = async publicIds => {
    const ids = [...new Set(publicIds.filter(id => id && pendingIds.current.has(id)))]
    if (!ids.length) return
    try {
      await apiRequest('/listings/media', {method: 'DELETE', body: {publicIds: ids}})
      ids.forEach(id => pendingIds.current.delete(id))
    } catch (error) {
      toast.error(`Could not remove the unused upload: ${error.message}`)
    }
  }
  const close = async () => {
    if (saving || Object.values(uploading).some(Boolean)) return
    if (!saved.current) await discardPending([...pendingIds.current])
    onClose()
  }
  const runUpload = async (key, path, field, files) => {
    setBusy(key, true)
    try {
      const result = await uploadFiles(path, field, files, percent => setProgress(previous => ({...previous, [key]: percent})))
      return result
    } catch (error) {
      toast.error(error.message)
      return null
    } finally {
      setBusy(key, false, 0)
    }
  }
  const uploadProducts = async fileList => {
    const files = [...fileList]
    if (!files.length) return
    if (media.productImages.length + files.length > 6) {
      toast.error('You can add up to 6 product display images.')
      return
    }
    const result = await runUpload('product', '/listings/media/product-images', 'images', files)
    if (!result) return
    setMedia(previous => ({...previous, productImages: [...previous.productImages, ...result.items]}))
    result.items.forEach(image => pendingIds.current.add(image.publicId))
  }
  const replaceImage = async (key, path, file) => {
    if (!file) return
    const result = await runUpload(key, path, 'image', [file])
    if (!result) return
    const imageKey = key === 'condition' ? 'foodConditionImage' : 'labelImage'
    const uploaded = result.image
    const old = media[imageKey]
    pendingIds.current.add(uploaded.publicId)
    setMedia(previous => ({...previous, [imageKey]: uploaded}))
    if (key === 'condition') setAiInspection(result.aiInspection)
    else setLabelData({...emptyLabel, ...result.labelData})
    if (old && pendingIds.current.has(old.publicId)) await discardPending([old.publicId])
  }
  const removeProductImage = async image => {
    setMedia(previous => ({...previous, productImages: previous.productImages.filter(item => item.publicId !== image.publicId)}))
    await discardPending([image.publicId])
  }
  const removeSpecialImage = async key => {
    const imageKey = key === 'condition' ? 'foodConditionImage' : 'labelImage'
    const old = media[imageKey]
    setMedia(previous => ({...previous, [imageKey]: null}))
    if (key === 'condition') setAiInspection(null)
    else setLabelData({...emptyLabel})
    if (old) await discardPending([old.publicId])
  }

  const manualDates = form.manualDates || blank.manualDates
  const effectiveEndDate = listingExpiry(manualDates)
  const f = {...form, mfg: manualDates.manufacturingDate, exp: effectiveEndDate}
  const a = assess(f), compost = a.route === 'compost', dn = f.type === 'donation' || compost
  const used = edit ? db.orders.filter(order => order.lid === listing.id && order.status !== 'cancelled').reduce((total, order) => total + order.q, 0)
    + db.donations.filter(item => item.lid === listing.id && item.status !== 'rejected').reduce((total, item) => total + item.q, 0) : 0
  const hasOrders = edit && db.orders.some(order => order.lid === listing.id && order.status !== 'cancelled')
  const errs = [...a.why, ...listingErrors(f, {min: used, hasOrders, wasType: listing?.type})]
  const dateRows = compareListingDates(manualDates, labelData)
  const hasMismatch = dateRows.some(row => ['mismatch', 'requires_verification'].includes(row.status))
  const busy = Object.values(uploading).some(Boolean)
  const ok = ['Approved', 'Compost route'].includes(a.st) && !errs.length && !busy && !saving
  const I = (key, label, type = 'text', props = {}) => <Field label={label}><input type={type} value={form[key] ?? ''} onChange={event => set(key, event.target.value)} {...props}/></Field>
  const S = (key, label, options, props = {}) => <Field label={label}><select value={form[key]} onChange={event => set(key, event.target.value)} {...props}>{options.map(option => <option key={option}>{option}</option>)}</select></Field>
  const N = (key, label, int = true) => <Field label={label}><NumInput int={int} value={form[key]} onChange={value => set(key, value)}/></Field>

  const save = async () => {
    if (!ok) return
    setSaving(true)
    const payload = {
      ...f,
      manualDates,
      productImages: media.productImages,
      foodConditionImage: media.foodConditionImage,
      labelImage: media.labelImage,
      labelData,
      confirmDateReview,
      type: compost ? 'compost' : form.type,
      qty: +form.qty,
      orig: dn ? 0 : +form.orig,
      price: dn ? 0 : +form.price,
      thr: dn ? +form.qty : +form.thr,
      donate: dn || form.donate
    }
    try {
      const error = edit ? await editListing(listing.id, payload) : await addListing(payload)
      if (typeof error === 'string' && error) {
        toast.error(error)
        return
      }
      if (error?.warning) toast.error(error.warning)
      saved.current = true
      pendingIds.current.clear()
      toast.success(edit ? 'Listing updated' : compost ? 'Published for compost facilities' : 'Listing published')
      onClose()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal open={open} onClose={close}>
    <h3>{edit ? 'Edit listing' : 'Create surplus listing'}</h3>
    <p className="mut">Keep product, condition, and label images separate. Food images and OCR are not food-safety certification.</p>
    {I('name', 'Product name *', 'text', {maxLength: 60})}
    {S('cat', 'Category', CATS)}
    {compost ? <Field label="Listing type"><input value="Compost collection" disabled/></Field> : S('type', 'Listing type', ['sale', 'donation'])}
    {N('qty', 'Quantity *')}{edit && used > 0 && <small className="mut">{used} already ordered or donated. Quantity cannot go below this.</small>}
    {S('unit', 'Unit', ['pcs', 'packets', 'bundles', 'boxes', 'kg'])}
    {!dn && N('orig', 'Original price (NPR)', false)}{!dn && N('price', 'Surplus price (NPR)', false)}

    <section className="listing-upload-section">
      <h3>1. Product Display Images</h3>
      <p className="mut">These images represent the product everywhere it appears.</p>
      <Field label="Product display images (up to 6)">
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || saving} onChange={event => {uploadProducts(event.target.files); event.target.value = ''}}/>
      </Field>
      <UploadStatus busy={uploading.product} progress={progress.product || 0} text="Uploading product images…"/>
      <div className="upload-preview-grid">{media.productImages.map(image => <ImagePreview key={image.publicId} image={image} label="Product display image" onRemove={() => removeProductImage(image)}/>)}</div>
    </section>

    <section className="listing-upload-section">
      <h3>2. Food Condition Image</h3>
      <p className="mut">A separate photo for visible-condition analysis. It cannot detect bacteria or toxins.</p>
      <Field label="Food Condition Image">
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || saving} onChange={event => {replaceImage('condition', '/listings/media/food-condition', event.target.files?.[0]); event.target.value = ''}}/>
      </Field>
      <UploadStatus busy={uploading.condition} progress={progress.condition || 0} text="Uploading and scanning food condition…"/>
      {media.foodConditionImage && <ImagePreview image={media.foodConditionImage} label="Food condition image" onRemove={() => removeSpecialImage('condition')}/>}
      {aiInspection && <div className={`inspection-panel ${aiInspection.riskLevel === 'High' || aiInspection.analysisStatus !== 'completed' ? 'inspection-alert' : ''}`}>
        <div className="row"><b>Visual assessment</b><Pill c={aiInspection.riskLevel === 'High' ? 'r' : aiInspection.riskLevel === 'Unverified' ? 'a' : ''}>{aiInspection.analysisStatus === 'completed' ? aiInspection.riskLevel : 'Manual review'}</Pill><small className="mut">{Math.round((aiInspection.confidence || 0) * 100)}% model confidence</small></div>
        <div className="scan-list">{[
          ['Mold or fungal growth', aiInspection.moldDetected],
          ['Discoloration', aiInspection.discolorationDetected],
          ['Abnormal texture', aiInspection.textureAbnormality],
          ['Visible contamination', aiInspection.visibleContamination]
        ].map(([label, detected]) => <span key={label} className={aiInspection.analysisStatus === 'completed' && detected ? 'scan-hit' : ''}>{aiInspection.analysisStatus !== 'completed' ? 'Not assessed: ' : detected ? 'Detected: ' : 'Not detected: '}{label}</span>)}</div>
        {aiInspection.observations?.map((observation, index) => <p key={`${index}-${observation}`}>{observation}</p>)}
        <b>{aiInspection.recommendation || 'Manual Inspection Required'}</b>
        <small className="mut">Visual analysis cannot confirm safety or detect invisible hazards. Suspected mold/contamination blocks distribution until manual review.</small>
      </div>}
    </section>

    <section className="listing-upload-section">
      <h3>3. Product Label Image</h3>
      <p className="mut">PaddleOCR reads the packaging label; Gemini interprets the recognized text.</p>
      <Field label="Product Label Image">
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || saving} onChange={event => {replaceImage('label', '/listings/media/product-label', event.target.files?.[0]); event.target.value = ''}}/>
      </Field>
      <UploadStatus busy={uploading.label} progress={progress.label || 0} text="Uploading and extracting label information…"/>
      {media.labelImage && <ImagePreview image={media.labelImage} label="Product label image" onRemove={() => removeSpecialImage('label')}/>}
      {labelData.ocrMessage && <div className="warn">{labelData.ocrMessage}</div>}
      {labelData.interpretationMessage && <div className="warn">{labelData.interpretationMessage}</div>}
      {media.labelImage && labelData.ocrStatus && <p><Pill c={labelData.ocrStatus === 'completed' ? '' : 'a'}>OCR: {labelData.ocrStatus}</Pill> <Pill c={labelData.interpretationStatus === 'completed' ? '' : 'a'}>Label interpretation: {labelData.interpretationStatus}</Pill></p>}
      <div className="two2">
        <Field label="Label product name"><input value={labelData.productName || ''} onChange={event => setLabelData(previous => ({...previous, productName: event.target.value}))}/></Field>
        <Field label="Batch / lot number"><input value={labelData.batchNumber || ''} onChange={event => setLabelData(previous => ({...previous, batchNumber: event.target.value}))}/></Field>
        <Field label="Net weight"><input value={labelData.netWeight || ''} onChange={event => setLabelData(previous => ({...previous, netWeight: event.target.value}))}/></Field>
        <Field label="Storage instructions"><input value={labelData.storageInstructions || ''} onChange={event => setLabelData(previous => ({...previous, storageInstructions: event.target.value}))}/></Field>
      </div>
      <Field label="Ingredients (one per line)"><textarea value={(labelData.ingredients || []).join('\n')} onChange={event => setLabelData(previous => ({...previous, ingredients: event.target.value.split('\n').map(item => item.trim()).filter(Boolean)}))}/></Field>
      <h4>Interpreted label dates (editable; OCR evidence stays unchanged)</h4>
      <div className="two2">{dateFields.map(key => <Field key={key} label={{
        manufacturingDate: 'Label MFD',
        expiryDate: 'Label EXP',
        bestBeforeDate: 'Label Best Before',
        useByDate: 'Label Use By'
      }[key]}>
        <input type="date" value={dateInputValue(labelData[key])} onChange={event => setLabelData(previous => ({...previous, [key]: event.target.value}))}/>
      </Field>)}</div>
      {labelData.productName && <Button variant="ghost" onClick={() => set('name', labelData.productName)}>Use extracted product name</Button>}
      {labelData.extractedText && <details className="ocr-text"><summary>Recognized label text</summary><pre>{labelData.extractedText}</pre></details>}
    </section>

    <section className="listing-upload-section">
      <h3>4. Manual dates</h3>
      <p className="mut">Enter dates independently of label upload. OCR suggestions never replace these values.</p>
      <div className="two2">
        {dateFields.map(key => {
          const dateStatus = dateRows.find(row => row.key === key)?.status
          return <Field key={key} label={{
          manufacturingDate: 'Manufacturing Date (MFD)',
          expiryDate: 'Expiry Date (EXP)',
          bestBeforeDate: 'Best Before Date (optional)',
          useByDate: 'Use By Date (optional)'
        }[key]}>
          <input type="date" className={`date-input-${dateStatus}`} value={manualDates[key] || ''} max={key === 'manufacturingDate' ? dstr(0) : undefined} onChange={event => setManualDate(key, event.target.value)}/>
        </Field>})}
      </div>
      {dateRows.some(row => row.status !== 'not_detected') && <div className="date-comparison-wrap">
        <h4>Manual vs label dates</h4>
        <table className="date-comparison"><thead><tr><th>Field</th><th>Manual Input</th><th>OCR Extracted</th><th>Status</th></tr></thead>
          <tbody>{dateRows.map(row => <tr key={row.key} className={`date-${row.status}`}>
            <th>{row.label}</th><td>{row.manual || '—'}</td>
            <td>{row.extracted || row.rawText || 'Not detected'}{row.extracted && row.rawText && <small>Printed: “{row.rawText}”</small>}</td>
            <td><span className={`date-status ${row.status}`}>{row.status.replace('_', ' ')}</span></td>
          </tr>)}</tbody>
        </table>
        {hasMismatch && <div className="warn"><b>Date mismatch:</b> manually entered values are retained. Review the exact printed text and correct the manual date or confirm a manual review before distribution.</div>}
        {hasMismatch && <label className="row date-confirm"><input type="checkbox" checked={confirmDateReview} onChange={event => setConfirmDateReview(event.target.checked)}/>I checked the label and confirm the manual dates. Keep the entered values; do not replace them with OCR.</label>}
      </div>}
    </section>

    {S('store', 'Storage', ['Room temp', 'Refrigerated', 'Frozen', 'Hot-held'])}
    {I('allergens', 'Allergens')}
    {!dn && <label className="row"><input type="checkbox" checked={form.donate} onChange={event => set('donate', event.target.checked)}/>Hold back a donation threshold</label>}
    {!dn && form.donate && N('thr', 'Threshold (units reserved for organizations)')}
    {!compost && <>
      <label className="row"><input type="checkbox" checked={form.handled} onChange={event => set('handled', event.target.checked)}/>Stored and handled appropriately</label>
      <label className="row"><input type="checkbox" checked={form.clean} onChange={event => set('clean', event.target.checked)}/>No known contamination or pest exposure</label>
    </>}

    <section className="listing-upload-section final-review">
      <h3>5. Final review</h3>
      <div className="final-images">
        <div><b>Product display</b><div className="upload-preview-grid">{media.productImages.map(image => <ImagePreview key={image.publicId} image={image} label="Product" onRemove={() => removeProductImage(image)}/>)}</div></div>
        <div><b>Food condition</b>{media.foodConditionImage && <img src={media.foodConditionImage.url} alt="Food condition review"/>}</div>
        <div><b>Product label</b>{media.labelImage && <img src={media.labelImage.url} alt="Product label review"/>}</div>
      </div>
      {aiInspection && <p>Visual risk: <b>{aiInspection.riskLevel}</b> · {aiInspection.analysisStatus === 'completed'
        ? <>Mold: {aiInspection.moldDetected ? 'detected' : 'not detected'} · Visible contamination: {aiInspection.visibleContamination ? 'detected' : 'not detected'}.</>
        : 'No visual findings were available; manual inspection is required.'}</p>}
      {labelData.productName && <p>Label product: {labelData.productName} · Ingredients: {(labelData.ingredients || []).join(', ') || 'not detected'}</p>}
      <p>MFD {manualDates.manufacturingDate || '—'} · EXP {manualDates.expiryDate || '—'} · Best Before {manualDates.bestBeforeDate || '—'} · Use By {manualDates.useByDate || '—'}</p>
    </section>

    <h3 className="row" style={{marginTop: 12}}>{a.st === 'Approved' ? <ShieldCheck size={18}/> : compost ? <Recycle size={18}/> : <ShieldAlert size={18}/>}Assessment <Pill c={a.st === 'Approved' || compost ? '' : a.st === 'Blocked' ? 'r' : 'a'}>{a.st}</Pill></h3>
    {a.note && <div className="warn">{a.note}</div>}
    {a.dest.map(([key, value]) => <p key={key}><b>{key}</b>: {value}</p>)}
    {errs.map(warning => <p key={warning} className="form-error">• {warning}</p>)}
    {listing?.distributionBlocked && <div className="warn">Distribution is currently blocked pending manual review. Save changes, then complete the review from My Listings.</div>}
    <div className="warn">Gemini visual checks and OCR are assistive only, not a food-safety certificate. Human review is required when the system flags concerns.</div>
    <Button disabled={!ok} onClick={save}>{saving ? 'Saving…' : edit ? 'Save changes' : 'Publish listing'}</Button>
  </Modal>
}
