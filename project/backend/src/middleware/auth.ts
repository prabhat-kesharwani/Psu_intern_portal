import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Intern } from '../models/Intern';
import { Mentor } from '../models/Mentor';
import { Assignment } from '../models/Assignment';
import { JWT_SECRET } from '../config/env';
import { ApiError, JwtPayload, AuthenticatedRequestUser } from '../types';
import { logger } from '../config/logger';

/**
 * Middleware to authenticate JWT token
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError('Access token is required', 401));
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    
    // Find user or intern in database based on userType
    let user: any;
    let userType = 'user';
    
    if (decoded.userType === 'intern') {
      // For interns, look in the Intern collection
      user = await Intern.findById(decoded.userId).select('-password');
      userType = 'intern';
    } else {
      // For regular users, look in the User collection
      // First try to get the user with all fields to ensure department is included
      user = await User.findById(decoded.userId);
      userType = 'user';
    }

    if (!user) {
      return next(new ApiError('User not found', 401));
    }

    // Attach a complete user object that matches AuthenticatedRequestUser
    if (userType === 'intern') {
      req.user = {
        _id: user._id.toString(),
        empId: user.internId, // Add empId for consistency with frontend
        internId: user.internId,
        role: 'INTERN',
        name: user.name,
        email: user.email,
        department: user.department,
        userType: 'intern'
      } as any;
    } else {
      req.user = {
        _id: user._id.toString(),
        empId: user.empId,
        role: user.role,
        name: user.name,
        email: user.email,
        department: user.department,
        userType: 'user'
      } as any;
    }

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logger.warn('Invalid JWT token:', error.message);
      return next(new ApiError('Invalid access token', 401));
    }
    
    if (error instanceof jwt.TokenExpiredError) {
      logger.warn('Expired JWT token:', error.message);
      return next(new ApiError('Access token expired', 401));
    }
    
    next(error instanceof ApiError ? error : new ApiError((error as Error).message || 'Authentication failed', 500));
  }
};

/**
 * Middleware to authorize specific roles
 */
export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(`Unauthorized access attempt by user ${req.user._id} with role ${req.user.role}`);
      return next(new ApiError('Insufficient permissions', 403));
    }

    next();
  };
};

/**
 * Middleware to check if user owns the resource or has admin privileges
 */
export const authorizeOwnerOrAdmin = (resourceIdParam: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }

    const resourceId = req.params[resourceIdParam];
    const isOwner = req.user._id === resourceId || req.user.empId === resourceId;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      logger.warn(`Unauthorized resource access attempt by user ${req.user._id}`);
      return next(new ApiError('Access denied', 403));
    }

    next();
  };
};

/**
 * Middleware to check mentor access to intern resources
 */
export const authorizeMentorAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new ApiError('Authentication required', 401));
    }

    if (req.user.role === 'ADMIN') {
      return next();
    }

    if (req.user.role === 'MENTOR') {
      const internId = req.params.internId || req.body.internId;

      if (!internId) {
        return next(new ApiError('Intern ID is required', 400));
      }

      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor) {
        return next(new ApiError('Mentor record not found', 404));
      }

      const assignment = await Assignment.findOne({
        internId,
        mentorId: mentor._id,
        isActive: true,
      });

      if (!assignment) {
        logger.warn(`Mentor ${req.user._id} attempted to access intern ${internId} without assignment`);
        return next(new ApiError('Access denied to this intern', 403));
      }
    }

    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError((error as Error).message || 'Authorization failed', 500));
  }
};

/**
 * Optional authentication middleware (doesn't throw error if no token)
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    
    const user = await User.findById(decoded.userId).select('-password');

    if (user) {
      req.user = {
        _id: user._id.toString(),
        empId: user.empId,
        role: user.role,
        name: user.name,
        email: user.email,
        department: user.department,
      };
    }

    next();
  } catch (error) {
    next();
  }
};