import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiError } from '../types';
import { logger } from '../config/logger';

/**
 * Middleware to validate request body using Zod schema
 */
export const validateBody = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    try {
      logger.debug('Request body before validation:', req.body);
      const validatedData = schema.parse(req.body);
      req.body = validatedData;
      logger.debug('Request body after validation:', req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages: Record<string, string> = {};
        error.errors.forEach((err) => {
          const field = err.path.join('.');
          errorMessages[field] = err.message;
        });
        
        logger.warn('Validation error:', errorMessages);
        
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errorMessages
        });
      }
      next(error);
    }
  };
};

/**
 * Middleware to validate request query parameters
 */
export const validateQuery = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    try {
      const validatedData = schema.parse(req.query);
      req.query = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages: Record<string, string> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          errorMessages[field] = err.message;
        });
        
        logger.warn('Query validation error:', errorMessages);
        
        return res.status(400).json({
          success: false,
          message: 'Invalid query parameters',
          errors: errorMessages
        });
      }
      next(error);
    }
  };
};

/**
 * Middleware to validate request parameters
 */
export const validateParams = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    try {
      const validatedData = schema.parse(req.params);
      req.params = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages: Record<string, string> = {};
        error.errors.forEach(err => {
          const field = err.path.join('.');
          errorMessages[field] = err.message;
        });
        
        logger.warn('Params validation error:', errorMessages);
        
        return res.status(400).json({
          success: false,
          message: 'Invalid parameters',
          errors: errorMessages
        });
      }
      next(error);
    }
  };
};

/**
 * Middleware to validate file uploads
 */
export const validateFile = (options: {
  required?: boolean;
  maxSize?: number;
  allowedTypes?: string[];
}) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    const { required = false, maxSize = 5 * 1024 * 1024, allowedTypes = [] } = options;
    
    if (required && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'File is required',
        errors: { file: 'File is required' }
      });
    }
    
    if (!req.file) {
      return next(); // File is optional and not provided
    }
    
    // Check file size
    if (req.file.size > maxSize) {
      return res.status(400).json({
        success: false,
        message: `File size must be less than ${maxSize / (1024 * 1024)}MB`,
        errors: { file: `File size must be less than ${maxSize / (1024 * 1024)}MB` }
      });
    }
    
    // Check file type
    if (allowedTypes.length > 0 && !allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: `File type must be one of: ${allowedTypes.join(', ')}`,
        errors: { file: `File type must be one of: ${allowedTypes.join(', ')}` }
      });
    }
    
    next();
  };
};

/**
 * Middleware to sanitize input data
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  // Remove any potential XSS or injection attempts
  const sanitizeObject = (obj: any): any => {
    if (typeof obj === 'string') {
      return obj.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    }
    
    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }
    
    if (obj && typeof obj === 'object') {
      const sanitized: any = {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          sanitized[key] = sanitizeObject(obj[key]);
        }
      }
      return sanitized;
    }
    
    return obj;
  };
  
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  
  next();
};