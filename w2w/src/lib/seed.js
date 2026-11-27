import {dstr} from './domain'

export const seed = () => {
  const b = {type: 'sale', donate: true, status: 'active', store: 'Room temp', pick: '4 PM – 7 PM', dest: 'human'}
  return {
    listings: [
      {...b, id: 'L1', name: 'Bread Pack', cat: 'Bakery', qty: 50, unit: 'packets', orig: 120, price: 80, mfg: dstr(-1), exp: dstr(1), allergens: 'Wheat, Dairy', thr: 15, biz: 'Himalayan Bakery', bizId: 'seed-hb', dist: 1.5},
      {...b, id: 'L2', name: 'Pastry Bundle', cat: 'Bakery', qty: 12, unit: 'bundles', orig: 500, price: 250, mfg: dstr(-1), exp: dstr(1), allergens: 'Wheat, Dairy, Eggs', thr: 2, store: 'Refrigerated', biz: 'Himalayan Bakery', bizId: 'seed-hb', dist: 1.5},
      {...b, id: 'L3', name: 'Veg Meal Box', cat: 'Meals', qty: 8, unit: 'boxes', orig: 300, price: 150, mfg: dstr(0), exp: dstr(1), allergens: 'Soy', thr: 0, donate: false, store: 'Refrigerated', biz: 'Fresh Kitchen', bizId: 'seed-fk', dist: 2},
      {...b, id: 'L4', name: 'Fruit Basket', cat: 'Fruits', qty: 6, unit: 'baskets', orig: 400, price: 200, mfg: dstr(-2), exp: dstr(2), allergens: '', thr: 0, donate: false, biz: 'Fresh Mart', bizId: 'seed-fm', dist: 3.2}
    ],
    orders: [], compostCollections: [], favs: {}, notifs: [], reviews: [],
    donations: [{id: 'D1', lid: null, name: 'Vegetable Box', cat: 'Vegetables', unit: 'kg', biz: 'Fresh Mart', bizId: 'seed-fm', q: 15, q0: 15, dl: 'Today, 6 PM', status: 'offered', dest: 'human', src: 'fresh', rejections: []}]
  }
}

/* Public details for the demo businesses that exist only in the seed data (they have no login) */
const SINCE = Date.UTC(2025, 5, 1)
export const SEED_BIZ = {
  'seed-hb': {name: 'Himalayan Bakery', address: 'Thamel, Kathmandu', pick: '4 PM – 7 PM', desc: 'Neighbourhood bakery selling day-end bread and pastries at a discount.', regNo: 'PAN 600123456', phone: '9800000001'},
  'seed-fk': {name: 'Fresh Kitchen', address: 'Lazimpat, Kathmandu', pick: '4 PM – 7 PM', desc: 'Ready-to-eat vegetarian meals, boxed fresh every day.', regNo: 'PAN 600234567', phone: '9800000002'},
  'seed-fm': {name: 'Fresh Mart', address: 'Baneshwor, Kathmandu', pick: '4 PM – 7 PM', desc: 'Fruit and vegetable grocer rescuing surplus produce.', regNo: 'PAN 600345678', phone: '9800000003'}
}
