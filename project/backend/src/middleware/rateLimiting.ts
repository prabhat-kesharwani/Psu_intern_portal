import { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS, NODE_ENV } from '../config/env';
import { logger } from '../config/logger';
import { ApiError } from '../types';

// Create global rate limiter instance for all routes
// Note: RateLimiterMemory options do not accept keyGenerator; consume() takes a key.
const rateLimiter = new RateLimiterMemory({
  points: NODE_ENV === 'development' ? 5000 : RATE_LIMIT_MAX_REQUESTS, // Much higher limit in development
  duration: Math.floor(RATE_LIMIT_WINDOW_MS / 1000),
});

// Rate limiting middleware for general routes
export const rateLimitMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await rateLimiter.consume(req.ip || req.headers['x-forwarded-for'] as string || 'unknown');
    next();
  } catch (rejRes: any) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;

    logger.warn(`Rate limit exceeded for IP: ${req.ip}`, {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.url,
      method: req.method,
    });

    res.set('Retry-After', String(secs));
    return next(new ApiError('Too many requests, please try again later', 429));
  }
};

// Setup rate limiting for Express app
export const setupRateLimiting = (app: any) => {
  // In development, be more lenient with rate limiting
  if (NODE_ENV === 'development') {
    logger.info('Development mode: Using relaxed rate limiting');
    
    // Apply relaxed rate limiting to all routes
    app.use(rateLimitMiddleware);
    
    // Stricter rate limiting ONLY for LOGIN endpoint in development
    const loginRateLimiter = new RateLimiterMemory({
      points: 100, // 100 login attempts allowed per 15 minutes per IP in development
      duration: 900, // 15 minutes
    });

    app.use('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
      try {
        await loginRateLimiter.consume(req.ip || req.headers['x-forwarded-for'] as string || 'unknown');
        next();
      } catch (rejRes: any) {
        const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
        logger.warn(`Login rate limit exceeded for IP: ${req.ip}`);
        res.set('Retry-After', String(secs));
        return next(new ApiError('Too many authentication attempts, please try again later', 429));
      }
    });
  } else {
    // Production mode: Use strict rate limiting
    logger.info('Production mode: Using strict rate limiting');
    
    // Apply general rate limiting to all routes
    app.use(rateLimitMiddleware);

    // Stricter rate limiting for LOGIN endpoint in production
    const loginRateLimiter = new RateLimiterMemory({
      points: 50, // 50 login attempts allowed per 15 minutes per IP
      duration: 900, // 15 minutes
    });

    app.use('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
      try {
        await loginRateLimiter.consume(req.ip || req.headers['x-forwarded-for'] as string || 'unknown');
        next();
      } catch (rejRes: any) {
        const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
        logger.warn(`Login rate limit exceeded for IP: ${req.ip}`);
        res.set('Retry-After', String(secs));
        return next(new ApiError('Too many authentication attempts, please try again later', 429));
      }
    });
  }
};
