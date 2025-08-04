const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const commentsRouter = require('./comments');
const favoritesRouter = require('./favorites');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allow all origins by default
app.use(express.json());
app.use(morgan('dev')); // Logs each request to the console

// Serve static frontend files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname)));

// API routes
app.use('/api/comments', commentsRouter);
app.use('/api/favorites', favoritesRouter);

// Serve index.html for all other routes (SPA fallback)
app.get('*', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server is running at http://localhost:${PORT}`);
});