const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./db');

const authRoutes = require('./routes/auth');
const resourceRoutes = require('./routes/resources');
const reviewRoutes = require('./routes/reviews');
const metaRoutes = require('./routes/meta');
const adminRoutes = require('./routes/admin');
const shoutboxRoutes = require('./routes/shoutbox');
const corRoutes = require('./routes/cor');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving (avatars, attachments, cors)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shoutbox', shoutboxRoutes);
app.use('/api/cor', corRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'Student Academic Resource Exchange (EARIST)',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend in production if built
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`Student Academic Resource Exchange Server`);
  console.log(`Running on: http://localhost:${PORT}`);
  console.log(`Default Admin: admin@earist.edu.ph / Admin123!`);
  console.log(`Default Student: maryann.baron@earist.edu.ph / Password123!`);
  console.log(`=======================================================`);
});
