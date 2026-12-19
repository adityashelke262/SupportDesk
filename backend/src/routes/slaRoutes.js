import { Router } from 'express';
import * as slaController from '../controllers/slaController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { slaParams, updateSlaSchema } from '../validators/slaValidators.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', slaController.list);
router.patch(
  '/:priority',
  validate({ params: slaParams, body: updateSlaSchema }),
  slaController.update,
);

export default router;
