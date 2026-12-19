import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { listNotificationsSchema } from '../validators/insightValidators.js';

const router = Router();

// Open to every role: the service only ever returns the user's own notifications.
router.use(authenticate);

router.get('/', validate({ query: listNotificationsSchema }), notificationController.list);
router.get('/unread-count', notificationController.unreadCount);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', validate({ params: idParams }), notificationController.markRead);

export default router;
