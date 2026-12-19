import { Router } from 'express';
import healthRoutes from './healthRoutes.js';

// Every feature router is mounted here, so this file is the map of the API.
const router = Router();

router.use('/health', healthRoutes);

export default router;
