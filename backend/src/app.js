import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './core/config/env.js';
import { checkDbConnection } from './core/config/db.js';
import authRoutes from './features/auth/index.js';
import adminRoutes from './features/admin/index.js';
import libraryRoutes from './features/library/index.js';
import { errorHandler } from './core/middleware/errorHandler.js';
import { apiLimiter } from './core/middleware/rateLimiter.js';
import { requestId } from './core/middleware/requestId.js';
import { apiCacheControl } from './core/middleware/apiCacheControl.js';
import teacherRoutes from './features/teacher/index.js';
import studentRoutes from './features/student/index.js';
import sessionsRoutes from './features/sessions/index.js';
import attemptsRoutes from './features/attempts/index.js';
import notificationsRoutes from './features/notifications/index.js';

const app = express();
export const lifecycle = { isShuttingDown: false };

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(requestId);
app.use('/api', apiCacheControl);
app.use(express.json({ limit: '10mb' }));

const healthHandler = async (_req, res) => {
  if (lifecycle.isShuttingDown) {
    return res.status(503).json({
      status: 'error',
      db: 'shutting_down',
      message: 'Server is shutting down',
    });
  }
  try {
    const db = await checkDbConnection();
    return res.json({ status: 'ok', db: 'connected', timestamp: db.now });
  } catch (err) {
    return res.status(503).json({
      status: 'error',
      db: 'disconnected',
      message: env.isProduction ? 'Database unavailable' : err.message,
    });
  }
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/tests', (_req, res) => {
  res.status(404).json({ message: 'Use the authorized test library.' });
});

const apiRouter = express.Router();
apiRouter.use(apiLimiter);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/library', libraryRoutes);
apiRouter.use('/teacher', teacherRoutes);
apiRouter.use('/student', studentRoutes);
apiRouter.use('/sessions', sessionsRoutes);
apiRouter.use('/attempts', attemptsRoutes);
apiRouter.use('/notifications', notificationsRoutes);

apiRouter.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use('/api/v1', apiRouter);
app.use('/api', apiRouter);

app.use(errorHandler);

export default app;
