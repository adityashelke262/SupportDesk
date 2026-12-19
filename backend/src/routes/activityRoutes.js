import { Router } from 'express';
import { activity } from '../controllers/insightController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { listActivitySchema } from '../validators/insightValidators.js';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ query: listActivitySchema }),
  activity,
);

export default router;
