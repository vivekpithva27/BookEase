import { Router } from 'express'
import {
  deleteNotificationHandler,
  getPreferencesHandler,
  getUnreadCountHandler,
  listNotificationsHandler,
  markAllReadHandler,
  markNotificationReadHandler,
  updatePreferencesHandler,
} from '../controllers/notification.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { updateNotificationPreferencesSchema } from '../validators/notification.validator.js'

const router = Router()

router.use(requireAuth)

router.get('/', listNotificationsHandler)
router.get('/unread-count', getUnreadCountHandler)
router.get('/preferences', getPreferencesHandler)
router.put(
  '/preferences',
  validateBody(updateNotificationPreferencesSchema),
  updatePreferencesHandler,
)
router.patch('/read-all', markAllReadHandler)
router.patch('/:id/read', markNotificationReadHandler)
router.delete('/:id', deleteNotificationHandler)

export default router
