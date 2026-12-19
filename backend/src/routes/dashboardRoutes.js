import { Router } from 'express';
import { getStats } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

// Open to every role: the service decides which statistics each role receives.
router.get('/stats', authenticate, getStats);

export default router;
