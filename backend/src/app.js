const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { client } = require('./config/database');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.disable('x-powered-by');

/* ---------------------------- CORS ---------------------------- */
const allowedOrigins = String(process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / server-to-server requests (no Origin header)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error(`Origin ${origin} is not allowed by CORS`);
      err.statusCode = 403;
      return callback(err);
    },
  })
);

/* ------------------------- Body parsing ------------------------ */
app.use(express.json({ limit: '1mb' }));

/* ------------------------- Request log ------------------------- */
if (process.env.NODE_ENV !== 'test' && process.env.QUIET_LOGS !== 'true') {
  app.use((req, res, next) => {
    if (!req.originalUrl.startsWith('/api')) return next();
    const startedAt = Date.now();
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
    });
    return next();
  });
}

/* --------------------------- Routes ---------------------------- */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Walora API is running.',
    data: {
      database: client,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reports', reportRoutes);

/* ------------------------ Error handling ----------------------- */
app.use(notFound);
app.use(errorHandler);

module.exports = app;
