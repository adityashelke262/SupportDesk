import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { loginLimiter, passwordLimiter, registerLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', registerLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', loginLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', authController.logout);
router
  .route('/me')
  .all(authenticate)
  .get(authController.getCurrentUser)
  .patch(validate({ body: updateProfileSchema }), authController.updateProfile);
router.patch(
  '/password',
  authenticate,
  passwordLimiter,
  validate({ body: changePasswordSchema }),
  authController.changePassword,
);

export default router;
