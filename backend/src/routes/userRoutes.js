import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { idParams } from '../validators/common.js';
import { listUsersSchema, updateUserStatusSchema } from '../validators/userValidators.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', validate({ query: listUsersSchema }), userController.list);
router.get('/:id', validate({ params: idParams }), userController.get);
router.patch(
  '/:id/status',
  validate({ params: idParams, body: updateUserStatusSchema }),
  userController.updateStatus,
);

export default router;
