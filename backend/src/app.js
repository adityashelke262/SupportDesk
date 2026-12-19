import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { verifyOrigin } from './middleware/verifyOrigin.js';
import './models/index.js';
import apiRoutes from './routes/index.js';

// The root file of the backend: middleware, models and routes all come together here.
// It does not open a port, which lets the tests use it directly.
const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// Responses contain private data, so browsers and proxies must not store them.
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', verifyOrigin, apiRoutes);

// Order matters: these run only when nothing above has answered.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
