import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { checkDbConnection } from './config/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import libraryRoutes from './modules/library/library.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { requestId } from './middleware/requestId.js';
import teacherRoutes from './modules/teacher/teacher.routes.js';
import studentRoutes from './modules/student/student.routes.js';
import sessionsRoutes from './modules/sessions/sessions.routes.js';
import attemptsRoutes from './modules/attempts/attempts.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(requestId);
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    const db = await checkDbConnection();
    res.json({ status: 'ok', db: 'connected', timestamp: db.now });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      message: env.isProduction ? 'Database unavailable' : err.message,
    });
  }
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
