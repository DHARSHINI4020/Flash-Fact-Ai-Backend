require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, param, query, validationResult } = require('express-validator');
const axios = require('axios');
const { connectDB, disconnectDB } = require('./db');
const News = require('./models/News');
const logger = require('./utils/logger');
const authMiddleware = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 3000;

const path = require('path');

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"]
    }
  }
}));

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Serve static video files with proper headers
// app.use('/videos', express.static('generated_videos', {
//   setHeaders: (res, path) => {
//     res.setHeader('Content-Type', 'video/mp4');
//     res.setHeader('Accept-Ranges', 'bytes');
//   }
// }));

// ✅ Allow videos to load cross-origin (for React frontend)
app.use(
  "/videos",
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:3000"
    ],
    methods: ["GET", "HEAD"],
    allowedHeaders: ["Range"],
  }),
  express.static(path.join(__dirname, "generated_videos"), {
    setHeaders: (res) => {
      res.setHeader("Content-Type", "video/mp4");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "unsafe-none");
      res.setHeader("Timing-Allow-Origin", "*");
    },
  })
);

// Serve public HTML files for testing
app.use(express.static('public'));

// Connect to MongoDB
connectDB().catch((err) => {
  logger.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});

// Helper function to call NLP service
const analyzeWithNLP = async (content) => {
  try {
    const response = await axios.post(
      `${process.env.NLP_SERVICE_URL}/analyze`,
      { content },
      { timeout: 30000 }
    );
    return response.data;
  } catch (error) {
    logger.error('NLP service error:', error.message);
    return null;
  }
};

// ==================== ROUTES ====================

// Health check
app.get('/', (req, res) => {
  res.json({
    message: 'FlashFact-AI Backend is running',
    version: '1.0.0',
    status: 'healthy'
  });
});

// API health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongodb: 'connected'
  });
});

// Create news article with NLP analysis
app.post('/api/news', [
  body('title').trim().isLength({ min: 10, max: 200 }).withMessage('Title must be 10-200 characters'),
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('author').optional().trim().isLength({ max: 100 }),
  body('source').optional().trim().isLength({ max: 100 }),
  body('sourceUrl').optional().isURL().withMessage('Invalid source URL'),
  body('category').optional().isIn(['politics', 'technology', 'business', 'entertainment', 'sports', 'health', 'science', 'other'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    // Create news article
    const news = new News({
      title: req.body.title,
      content: req.body.content,
      author: req.body.author,
      source: req.body.source,
      sourceUrl: req.body.sourceUrl,
      category: req.body.category || 'other',
      tags: req.body.tags || []
    });
    
    await news.save();
    logger.info(`News article created: ${news._id}`);
    
    // Analyze with NLP service (async)
    const nlpResult = await analyzeWithNLP(req.body.content);
    
    if (nlpResult) {
      news.summary = nlpResult.summary;
      news.sentiment = nlpResult.sentiment;
      news.sentimentScore = nlpResult.sentiment_score;
      await news.save();
      logger.info(`News article ${news._id} analyzed successfully`);
    } else {
      logger.warn(`NLP analysis failed for article ${news._id}`);
    }
    
    res.status(201).json(news);
  } catch (err) {
    logger.error('Error creating news:', err);
    res.status(500).json({ error: 'Failed to create article' });
  }
});

// Get all news articles with pagination and filters
app.get('/api/news', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  query('category').optional().isIn(['politics', 'technology', 'business', 'entertainment', 'sports', 'health', 'science', 'other']),
  query('sentiment').optional().isIn(['positive', 'negative', 'neutral']),
  query('factCheckStatus').optional().isIn(['verified', 'unverified', 'fake', 'misleading', 'pending'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    // Build filter
    const filter = { isDeleted: false };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.sentiment) filter.sentiment = req.query.sentiment;
    if (req.query.factCheckStatus) filter.factCheckStatus = req.query.factCheckStatus;
    
    const [newsList, total] = await Promise.all([
      News.find(filter)
        .select('-isDeleted')
        .skip(skip)
        .limit(limit)
        .sort({ publishedAt: -1 }),
      News.countDocuments(filter)
    ]);
    
    res.json({
      data: newsList,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    logger.error('Error fetching news:', err);
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
});

// Search news articles with automatic video generation
app.get('/api/news/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const results = await News.searchArticles(req.query.q, {
      page,
      limit,
      category: req.query.category,
      sentiment: req.query.sentiment
    });
    
    // Return results immediately
    res.json({ 
      data: results,
      total: results.length
    });
    
    // Generate videos in background (fire and forget)
    setImmediate(() => {
      generateVideosForArticles(results);
    });
    
  } catch (err) {
    logger.error('Error searching news:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Background video generation function
async function generateVideosForArticles(articles) {
  const articlesNeedingVideo = articles.filter(article => !article.videoUrl);
  
  if (articlesNeedingVideo.length === 0) {
    return;
  }
  
  logger.info(`Background video generation started for ${articlesNeedingVideo.length} articles`);
  
  // Process videos sequentially to avoid overwhelming the system
  for (const article of articlesNeedingVideo) {
    try {
      logger.info(`Generating video for article ${article._id}: ${article.title.substring(0, 50)}...`);
      
      const videoResponse = await axios.post(
        `${process.env.NLP_SERVICE_URL}/generate-video`,
        { 
          title: article.title,
          content: article.content,
          summary: article.summary || '',
          category: article.category || 'other'
        },
        { timeout: 180000 } // 3 minute timeout
      );
      
      // Update article with video URL
      const videoUrl = `/videos/${videoResponse.data.video_filename}`;
      await News.findByIdAndUpdate(article._id, { videoUrl });
      
      logger.info(`✅ Video generated successfully for article ${article._id}: ${videoResponse.data.video_filename}`);
      
    } catch (error) {
      logger.error(`❌ Failed to generate video for article ${article._id}:`, error.message);
      // Continue with next article even if one fails
    }
  }
  
  logger.info(`Background video generation completed`);
}

// Get single news article by ID
app.get('/api/news/:id', [
  param('id').isMongoId().withMessage('Invalid article ID')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const news = await News.findOne({ _id: req.params.id, isDeleted: false });
    
    if (!news) {
      return res.status(404).json({ error: 'News article not found' });
    }
    
    // Increment view count
    await news.incrementViews();
    
    res.json(news);
  } catch (err) {
    logger.error(`Error fetching news ${req.params.id}:`, err);
    res.status(500).json({ error: 'Failed to fetch article' });
  }
});

// Update news article by ID (requires authentication)
app.put('/api/news/:id', 
  // authMiddleware, // Uncomment when auth is fully implemented
  [
    param('id').isMongoId().withMessage('Invalid article ID'),
    body('title').optional().trim().isLength({ min: 10, max: 200 }),
    body('content').optional().trim().isLength({ min: 50 }),
    body('factCheckStatus').optional().isIn(['verified', 'unverified', 'fake', 'misleading', 'pending'])
  ], 
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    try {
      const updateData = {};
      const allowedFields = ['title', 'content', 'author', 'source', 'sourceUrl', 'category', 'tags', 'factCheckStatus'];
      
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field];
        }
      });
      
      const news = await News.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        updateData,
        { new: true, runValidators: true }
      );
      
      if (!news) {
        return res.status(404).json({ error: 'News article not found' });
      }
      
      logger.info(`News article ${req.params.id} updated`);
      res.json(news);
    } catch (err) {
      logger.error(`Error updating news ${req.params.id}:`, err);
      res.status(500).json({ error: 'Failed to update article' });
    }
});

// Soft delete news article by ID (requires authentication)
app.delete('/api/news/:id',
  // authMiddleware, // Uncomment when auth is fully implemented
  [
    param('id').isMongoId().withMessage('Invalid article ID')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    try {
      const news = await News.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        { isDeleted: true },
        { new: true }
      );
      
      if (!news) {
        return res.status(404).json({ error: 'News article not found' });
      }
      
      logger.info(`News article ${req.params.id} deleted`);
      res.json({ message: 'News article deleted successfully' });
    } catch (err) {
      logger.error(`Error deleting news ${req.params.id}:`, err);
      res.status(500).json({ error: 'Failed to delete article' });
    }
});

// Re-analyze article with NLP
app.post('/api/news/:id/analyze', [
  param('id').isMongoId().withMessage('Invalid article ID')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const news = await News.findOne({ _id: req.params.id, isDeleted: false });
    
    if (!news) {
      return res.status(404).json({ error: 'News article not found' });
    }
    
    const nlpResult = await analyzeWithNLP(news.content);
    
    if (!nlpResult) {
      return res.status(503).json({ error: 'NLP service unavailable' });
    }
    
    news.summary = nlpResult.summary;
    news.sentiment = nlpResult.sentiment;
    news.sentimentScore = nlpResult.sentiment_score;
    await news.save();
    
    logger.info(`News article ${req.params.id} re-analyzed`);
    res.json(news);
  } catch (err) {
    logger.error(`Error re-analyzing news ${req.params.id}:`, err);
    res.status(500).json({ error: 'Failed to re-analyze article' });
  }
});

// Check video generation status for multiple articles
app.post('/api/news/video-status', [
  body('articleIds').isArray().withMessage('articleIds must be an array'),
  body('articleIds.*').isMongoId().withMessage('Invalid article ID')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const articles = await News.find({
      _id: { $in: req.body.articleIds },
      isDeleted: false
    }).select('_id videoUrl');
    
    const status = articles.map(article => ({
      articleId: article._id,
      hasVideo: !!article.videoUrl,
      videoUrl: article.videoUrl || null
    }));
    
    res.json({ status });
  } catch (err) {
    logger.error('Error checking video status:', err);
    res.status(500).json({ error: 'Failed to check video status' });
  }
});

// Generate video for article
app.post('/api/news/:id/generate-video', [
  param('id').isMongoId().withMessage('Invalid article ID')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  try {
    const news = await News.findOne({ _id: req.params.id, isDeleted: false });
    
    if (!news) {
      return res.status(404).json({ error: 'News article not found' });
    }
    
    logger.info(`Generating video for article ${req.params.id}...`);
    
    // Call NLP service to generate video
    const videoResponse = await axios.post(
      `${process.env.NLP_SERVICE_URL}/generate-video`,
      { 
        title: news.title,
        content: news.content,
        summary: news.summary || '',
        category: news.category || 'other'
      },
      { timeout: 180000 } // 3 minute timeout for video generation
    );
    
    // Update article with video URL
      news.videoUrl = `/videos/${videoResponse.data.video_filename}`;
    await news.save();
    
    logger.info(`Video generated successfully for article ${req.params.id}: ${videoResponse.data.video_filename}`);
    
    res.json({
      success: true,
      message: 'Video generated successfully',
      videoUrl: news.videoUrl,
      videoFilename: videoResponse.data.video_filename,
      article: news
    });
    
  } catch (err) {
    logger.error(`Error generating video for ${req.params.id}:`, err);
    
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'NLP service unavailable' });
    }
    
    if (err.response?.status === 400) {
      return res.status(400).json({ error: err.response.data.detail || 'Invalid request' });
    }
    
    res.status(500).json({ error: 'Failed to generate video' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  logger.info(`Server started on port ${port}`);
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      await disconnectDB();
      logger.info('Graceful shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error('Error during graceful shutdown:', err);
      process.exit(1);
    }
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
