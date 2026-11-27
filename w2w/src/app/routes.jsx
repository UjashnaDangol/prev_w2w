import {LayoutDashboard, Package, ClipboardList, HeartHandshake, Search, ShoppingBag, Gift, Inbox, CalendarClock, SlidersHorizontal, Store, Star, UserCircle} from 'lucide-react'
import BDash from '../features/business/Dashboard'
import BList from '../features/business/Listings'
import BOrd from '../features/business/Orders'
import BDon from '../features/business/Donations'
import BRev from '../features/business/Reviews'
import CExp from '../features/customer/Explore'
import COrd from '../features/customer/Orders'
import CRew from '../features/customer/Rewards'
import ODash from '../features/org/Dashboard'
import OFeed from '../features/org/Feed'
import OCol from '../features/org/Collections'
import OReq from '../features/org/Requirements'
import MyProfile from '../features/profile/MyProfile'

export const ROLES = [['customer', 'Customer', ShoppingBag, 'Buy surplus food at a discount'], ['business', 'Business', Store, 'List surplus food to sell or donate'], ['org', 'Organization', HeartHandshake, 'Receive food donations or manage compost collections']]
const PROFILE = {path: 'profile', label: 'My Profile', icon: UserCircle, el: MyProfile}
export const NAV = {
  business: [{path: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, el: BDash}, {path: 'listings', label: 'My Listings', icon: Package, el: BList}, {path: 'orders', label: 'Orders', icon: ClipboardList, el: BOrd}, {path: 'donations', label: 'Donations', icon: HeartHandshake, el: BDon}, {path: 'reviews', label: 'Reviews', icon: Star, el: BRev}, PROFILE],
  customer: [{path: 'explore', label: 'Explore Food', icon: Search, el: CExp}, {path: 'orders', label: 'My Orders', icon: ShoppingBag, el: COrd}, {path: 'rewards', label: 'Rewards & Impact', icon: Gift, el: CRew}, PROFILE],
  org: [{path: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, el: ODash}, {path: 'feed', label: 'Available Donations', icon: Inbox, el: OFeed}, {path: 'collections', label: 'Collections', icon: CalendarClock, el: OCol}, {path: 'requirements', label: 'Requirements', icon: SlidersHorizontal, el: OReq}, PROFILE]
}
