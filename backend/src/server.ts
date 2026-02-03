import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cron from 'node-cron';
import actionItemRoutes from './routes/actionItems';
import { errorHandler, requestLogger } from './middleware/errorHandler';
import { integrationService } from './services/integrationService';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Routes
app.get('/health', (req: express.Request, res: express.Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/action-items', actionItemRoutes);

// Error handling
app.use(errorHandler);

// Schedule background jobs
// Process queued actions every 5 minutes
cron.schedule('*/5 * * * *', () => {
  console.log('[CRON] Running scheduled queue processing');
  integrationService.processQueue();
});

// Check for upcoming reminders every minute
cron.schedule('* * * * *', () => {
  // In production, fetch items due soon and process notifications
  console.log('[CRON] Checking for upcoming reminders');
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   Action Item Manager API                            ║
║   Server running on http://localhost:${PORT}         ║
║                                                       ║
║   API Endpoints:                                      ║
║   - GET    /health                                    ║
║   - GET    /api/action-items                         ║
║   - GET    /api/action-items/:id                     ║
║   - POST   /api/action-items                         ║
║   - PUT    /api/action-items/:id                     ║
║   - DELETE /api/action-items/:id                     ║
║   - POST   /api/action-items/:id/complete            ║
║   - POST   /api/action-items/sync                    ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);
});

export default app;
