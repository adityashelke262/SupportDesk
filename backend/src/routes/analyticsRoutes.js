import { Router } from 'express';
import { analytics } from '../controllers/insightController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { analyticsSchema } from '../validators/insightValidators.js';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ query: analyticsSchema }),
  analytics,
);

export default router;
