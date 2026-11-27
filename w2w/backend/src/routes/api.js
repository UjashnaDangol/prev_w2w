import {Router} from 'express'
import {authenticate, authorize} from '../middleware/auth.js'
import {asyncHandler, HttpError} from '../utils/errors.js'
import {User} from '../models/index.js'
import {register, login, me, bootstrap} from '../controllers/authController.js'
import {updateProfile, getPublicProfile} from '../controllers/profileController.js'
import {listListings, createListing, updateListing, deleteListing, setListingStatus, toggleFavorite, approveListingReview} from '../controllers/listingController.js'
import {listOrders, createOrder, updateOrder} from '../controllers/orderController.js'
import {listDonations, createDonation, updateDonation} from '../controllers/donationController.js'
import {updateCompostCollection} from '../controllers/compostCollectionController.js'
import {uploadFoodConditionImage, uploadProductImages, uploadProductLabelImage, deletePendingMedia} from '../controllers/listingMediaController.js'
import {listingUpload} from '../middleware/listingUpload.js'
import {listReviews, createReview, updateReview, deleteReview} from '../controllers/reviewController.js'
import {listNotifications, updateNotification, clearNotifications} from '../controllers/notificationController.js'
import rateLimit from 'express-rate-limit'

const router = Router()
const protectedRouter = Router()
const mediaUploadLimit = rateLimit({windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false})

router.post('/auth/register', register)
router.post('/auth/login', login)
protectedRouter.use(authenticate)

protectedRouter.get('/auth/me', me)
protectedRouter.get('/bootstrap', bootstrap)
protectedRouter.patch('/profile', updateProfile)
protectedRouter.get('/profiles/:id', getPublicProfile)
protectedRouter.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find()
  res.json({items: users.map(user => ({
    id: user.id, role: user.role, name: user.name, contact: user.contact,
    ...(user.role === 'customer' ? {} : {phone: user.phone}),
    createdAt: user.createdAt, profile: user.profile
  }))})
}))

protectedRouter.get('/listings', listListings)
protectedRouter.post('/listings/media/product-images', mediaUploadLimit, authorize('business'), listingUpload.array('images', 6), uploadProductImages)
protectedRouter.post('/listings/media/food-condition', mediaUploadLimit, authorize('business'), listingUpload.single('image'), uploadFoodConditionImage)
protectedRouter.post('/listings/media/product-label', mediaUploadLimit, authorize('business'), listingUpload.single('image'), uploadProductLabelImage)
protectedRouter.delete('/listings/media', authorize('business'), deletePendingMedia)
protectedRouter.post('/listings', authorize('business'), createListing)
protectedRouter.patch('/listings/:id', authorize('business'), updateListing)
protectedRouter.patch('/listings/:id/review', authorize('business'), approveListingReview)
protectedRouter.delete('/listings/:id', authorize('business'), deleteListing)
protectedRouter.patch('/listings/:id/status', authorize('business'), setListingStatus)
protectedRouter.put('/favorites/:id', authorize('customer'), toggleFavorite)

protectedRouter.get('/orders', authorize('customer', 'business'), listOrders)
protectedRouter.post('/orders', authorize('customer'), createOrder)
protectedRouter.patch('/orders/:id', authorize('customer', 'business'), updateOrder)

protectedRouter.get('/donations', authorize('business', 'org'), listDonations)
protectedRouter.post('/donations', authorize('business'), createDonation)
protectedRouter.patch('/donations/:id', authorize('business', 'org'), updateDonation)
protectedRouter.patch('/compost-collections/:id', authorize('org'), updateCompostCollection)

protectedRouter.get('/reviews', listReviews)
protectedRouter.post('/reviews', authorize('customer', 'org'), createReview)
protectedRouter.patch('/reviews/:id', authorize('customer', 'org'), updateReview)
protectedRouter.delete('/reviews/:id', deleteReview)

protectedRouter.get('/notifications', listNotifications)
protectedRouter.patch('/notifications/all', updateNotification)
protectedRouter.patch('/notifications/:id', updateNotification)
protectedRouter.delete('/notifications', clearNotifications)

router.use(protectedRouter)
router.use((req, res, next) => next(new HttpError(404, `API route not found: ${req.method} ${req.originalUrl}`)))
export default router
