import {useEffect, useState} from 'react'
import {CAT_ICON} from '../../lib/domain'

export default function ListingImage({listing, className = 'listing-image'}) {
  const image = listing?.productImages?.[0]?.url
  const Icon = CAT_ICON[listing?.cat]
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [image])
  return <div className={className}>
    {image && !failed ? <img src={image} alt={`${listing?.name || 'Food product'}`} loading="lazy" onError={() => setFailed(true)}/> : Icon ? <Icon size={34}/> : null}
  </div>
}
