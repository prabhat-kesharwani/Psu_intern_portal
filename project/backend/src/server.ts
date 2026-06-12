import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import { PORT, NODE_ENV, CORS_ORIGIN } from './config/env';
import { logger, morganStream } from './config/logger';
// ⬇️ FIX: import the default singleton instance instead of the class
import DatabaseConnection from './config/database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { initializeWebSocket } from './services/websocket';
import { setupRateLimiting } from './middleware/rateLimiting';
import path from 'path';
import fs from 'fs';
import { UPLOAD_DIR } from './config/env';

// Import models to register schemas with Mongoose in correct order
import './models/User';
import './models/Intern';
import './models/Mentor';
import './models/Application';
import './models/Assignment';
import './models/Task';
import './models/Project';
import './models/Feedback';
import './models/Meeting';
import './models/PasswordResetToken';
import './models/HOD';
import './models/MentorRequest';
import './models/NOCRequest';

// Import routes
import authRoutes from './routes/auth';
import internRoutes from './routes/interns';
import applicationRoutes from './routes/applications';
import mentorRoutes from './routes/mentors';
import taskRoutes from './routes/tasks';
import projectRoutes from './routes/projects';
import feedbackRoutes from './routes/feedback';
import uploadRoutes from './routes/upload';
import certificateRoutes from './routes/certificates';
import passwordResetRoutes from './routes/passwordReset';
import hodRoutes from './routes/hod';
import ldTeamRoutes from './routes/ldTeam';
import mentorRequestRoutes from './routes/mentorRequests';
import nocRequestRoutes from './routes/nocRequests';
import emailRoutes from './routes/email';
import chatbotRoutes from "./routes/chatbot";

// adding this ***************
import resumeAnalysisRoutes from "./routes/resumeAnalysis";



// Create Express app
const app = express();
const server = createServer(app);

// Initialize Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || CORS_ORIGIN.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST'],
  },
});

// Initialize WebSocket service
initializeWebSocket(io);

// Security middleware
// Completely disable Helmet in development to avoid CSP issues
if (NODE_ENV === 'production') {
  app.use(helmet());
}
// In development, no Helmet middleware to avoid CSP restrictions

// CORS configuration
app.use(
  cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || CORS_ORIGIN.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
  })
);

// Rate limiting
setupRateLimiting(app);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
app.use(morgan('combined', { stream: morganStream }));

// Health check endpoint
app.get('/health', async (req, res) => {
  const dbHealthy = await DatabaseConnection.healthCheck();

  res.status(dbHealthy ? 200 : 503).json({
    status: dbHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: NODE_ENV,
    database: dbHealthy ? 'connected' : 'disconnected',
  });
});

// Static file serving for project uploads
app.get('/uploads/projects/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const uploadDir = path.resolve(UPLOAD_DIR); // Convert to absolute path
    const filePath = path.join(uploadDir, 'projects', filename);
    
    logger.info(`DEBUG: Serving file - UPLOAD_DIR: ${UPLOAD_DIR}, uploadDir: ${uploadDir}, filePath: ${filePath}`);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      logger.warn(`DEBUG: File not found at path: ${filePath}`);
      return res.status(404).json({ 
        success: false, 
        message: 'File not found' 
      });
    }
    
    // Serve the file
    res.sendFile(filePath);
  } catch (error) {
    logger.error('Error serving project file:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to serve file' 
    });
  }
});

// API routes

//** Adding this route for resume analysis******
app.use("/api/resume-analysis", resumeAnalysisRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/interns', internRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/mentors', mentorRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/password-reset', passwordResetRoutes);
app.use('/api/hod', hodRoutes);
app.use('/api/ld-team', ldTeamRoutes);
app.use('/api/mentor-requests', mentorRequestRoutes);
app.use('/api/noc-requests', nocRequestRoutes);
app.use('/api/email', emailRoutes);
app.use("/api/chatbot", chatbotRoutes);

// Handle preflight requests for uploads
app.options('/uploads/*', cors({
  origin: NODE_ENV === 'development' ? true : CORS_ORIGIN,
  credentials: true,
  methods: ['GET', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'],
}));

// Add explicit CSP headers to override browser defaults
app.use((req, res, next) => {
  if (NODE_ENV === 'development') {
    // Remove any existing CSP headers
    res.removeHeader('Content-Security-Policy');
    res.removeHeader('X-Frame-Options');
    
    // Set permissive CSP for development
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; frame-ancestors 'self' http://localhost:4173 http://localhost:3000 http://localhost:3001; frame-src 'self' http://localhost:3001 data: blob:; img-src 'self' data: blob: http://localhost:3001 https:;");
    
    // Allow framing from any origin in development
    res.setHeader('X-Frame-Options', 'ALLOWALL');
  }
  next();
});

// Serve uploaded files with CORS enabled
app.use('/uploads', cors({
  origin: NODE_ENV === 'development' ? true : CORS_ORIGIN, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'],
}), (req, res, next) => {
  // Add CORS headers for static files
  res.setHeader('Access-Control-Allow-Origin', NODE_ENV === 'development' ? '*' : CORS_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  // Additional headers for better cross-origin support
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');
  
  next();
}, express.static('uploads'));

// Test endpoint to verify uploads are accessible
app.get('/uploads-test', (req, res) => {
  res.json({
    message: 'Uploads endpoint is working',
    cors: 'enabled',
    environment: NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// Serve static files in production
if (NODE_ENV === 'production') {
  app.use(express.static('public'));

  // Catch all handler for SPA
  app.get('*', (req, res) => {
    res.sendFile('index.html', { root: 'public' });
  });
}

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      await DatabaseConnection.disconnect();
      logger.info('Database connection closed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force close after 30 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start server
const startServer = async () => {
  try {
    // Connect to database (instance method)
    await DatabaseConnection.connect();

    // Start HTTP server
    server.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT} in ${NODE_ENV} mode`);
      logger.info(`📊 Health check available at http://localhost:${PORT}/health`);
      logger.info(`🔗 API documentation available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Initialize server
startServer();

export { app, server, io };
