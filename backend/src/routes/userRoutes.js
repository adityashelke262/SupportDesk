import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { idParams } from '../validators/common.js';
import {
  listCustomersSchema,
  listUsersSchema,
  updateUserStatusSchema,
} from '../validators/userValidators.js';

const router = Router();

router.use(authenticate);

router.get(
  '/customers',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  validate({ query: listCustomersSchema }),
  userController.listCustomers,
);

// Everything below is for administrators only.
router.use(authorize(ROLES.ADMIN));

router.get('/', validate({ query: listUsersSchema }), userController.list);
router.get('/:id', validate({ params: idParams }), userController.get);
router.patch(
  '/:id/status',
  validate({ params: idParams, body: updateUserStatusSchema }),
  userController.updateStatus,
);

export default router;
