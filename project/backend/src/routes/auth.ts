import { Router } from 'express'; // <--- MODIFIED: Removed Request, Response, NextFunction
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Intern } from '../models';
import { JWT_SECRET, JWT_EXPIRES_IN, BCRYPT_ROUNDS } from '../config/env';
import { validateBody } from '../middleware/validation';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { LoginSchema, PasswordResetSchema, ApiError, AuthResponse } from '../types';
import { logger } from '../config/logger';
import passwordUtils from '../utils/passwordUtils';

const router = Router();

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login',
  validateBody(LoginSchema),
  // <--- MODIFIED: Removed ': Request, : Response' from the function signature
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    // First try to find a User (employee/admin)
    let user: any = await User.findOne({
      $or: [
        { username },
        { empId: username },
      ],
    });

    let isPasswordValid = false;
    let userType = 'user';

    if (user) {
      // Verify password for User
      isPasswordValid = await user.comparePassword(password);
    } else {
      // If no User found, try to find an Intern
      const intern = await Intern.findOne({ internId: username });
      
      if (intern) {
        // Verify password for Intern
        isPasswordValid = await passwordUtils.comparePassword(password, intern.password);
        user = intern; // No need to cast since user is already any
        userType = 'intern';
      }
    }

    if (!user || !isPasswordValid) {
      throw new ApiError('Invalid credentials', 401);
    }

    // Generate JWT token
    let payload: any;
    
    if (userType === 'user') {
      payload = {
        userId: user._id.toString(),
        empId: user.empId,
        role: user.role,
        userType: 'user',
      };
    } else {
      payload = {
        userId: user._id.toString(),
        empId: user.internId, // Add empId for consistency
        internId: user.internId,
        role: 'INTERN',
        userType: 'intern',
      };
    }
    
    // Ensure JWT_SECRET is a string
    if (!JWT_SECRET || typeof JWT_SECRET !== 'string') {
      throw new Error('JWT_SECRET is not properly configured');
    }
    
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // Remove password from response and ensure role is set
    let userWithoutPassword: any;
    
    if (userType === 'intern') {
      // For interns, manually construct the response object to ensure role is included
      userWithoutPassword = {
        _id: user._id,
        empId: user.internId, // Add empId field for consistency with frontend
        internId: user.internId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        institute: user.institute,
        course: user.course,
        semester: user.semester,
        rollNumber: user.rollNumber,
        department: user.department,
        startDate: user.startDate,
        endDate: user.endDate,
        address: user.address,
        referredBy: user.referredBy,
        referredByEmpId: user.referredByEmpId,
        documents: user.documents,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        role: 'INTERN',
        userType: 'intern'
      };
    } else {
      // For regular users, use toJSON but ensure role is preserved
      userWithoutPassword = user.toJSON();
    }

    const userIdentifier = userType === 'user' ? user.username : user.internId;
    logger.info(`${userType === 'user' ? 'User' : 'Intern'} ${userIdentifier} logged in successfully`);

    const response: AuthResponse = {
      token,
      user: userWithoutPassword,
    };

    res.json({
      success: true,
      data: response,
      message: 'Login successful',
    });
  })
);

/**
 * POST /api/auth/logout
 * Logout user (client-side token removal)
 */
router.post('/logout',
  authenticate,
  // <--- MODIFIED: Removed ': Request, : Response' from the function signature
  asyncHandler(async (req, res) => {
    logger.info(`User ${req.user?._id} logged out`);

    res.json({
      success: true,
      message: 'Logout successful',
    });
  })
);

/**
 * GET /api/auth/me
 * Get current user information
 */
router.get('/me',
  authenticate,
  // <--- MODIFIED: Removed ': Request, : Response' from the function signature
  asyncHandler(async (req, res) => {
    // Check if this is an intern or regular user based on JWT payload
    if (req.user?.userType === 'intern') {
      // For interns, fetch from Intern collection
      const { Intern } = await import('../models');
      const intern = await Intern.findById(req.user._id).select('-password');

      if (!intern) {
        throw new ApiError('Intern not found', 404);
      }

      // Construct response with empId for consistency
      const internResponse = {
        ...intern.toJSON(),
        empId: intern.internId, // Ensure empId is set for frontend compatibility
        role: 'INTERN'
      };

      res.json({
        success: true,
        data: internResponse,
      });
    } else {
      // For regular users, fetch from User collection
      const user = await User.findById(req.user!._id).select('-password');

      if (!user) {
        throw new ApiError('User not found', 404);
      }

      res.json({
        success: true,
        data: user.toJSON(),
      });
    }
  })
);

/**
 * POST /api/auth/reset-password
 * Reset user password (first login or change password)
 */
router.post('/reset-password',
  authenticate,
  validateBody(PasswordResetSchema),
  // <--- MODIFIED: Removed ': Request, : Response' from the function signature
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user!._id;

    // Get current user
    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new ApiError('Current password is incorrect', 400);
    }

    // Update password and mark first login as false
    user.password = newPassword;
    user.isFirstLogin = false;
    await user.save();

    logger.info(`User ${user.username} reset their password`);

    res.json({
      success: true,
      message: 'Password reset successfully',
    });
  })
);

/**
 * POST /api/auth/verify-token
 * Verify JWT token validity
 */
router.post('/verify-token',
  authenticate,
  // <--- MODIFIED: Removed ': Request, : Response' from the function signature
  asyncHandler(async (req, res) => {
    // Check if this is an intern or regular user based on JWT payload
    if (req.user?.userType === 'intern') {
      // For interns, fetch from Intern collection
      const { Intern } = await import('../models');
      const intern = await Intern.findById(req.user._id).select('-password');

      if (!intern) {
        throw new ApiError('Intern not found in database', 404);
      }

      // Construct response with empId for consistency
      const internResponse = {
        ...intern.toJSON(),
        empId: intern.internId, // Ensure empId is set for frontend compatibility
        role: 'INTERN'
      };

      res.json({
        success: true,
        data: internResponse,
        message: 'Token is valid',
      });
    } else {
      // For regular users, fetch from User collection
      const user = await User.findById(req.user!._id).select('-password');

      if (!user) {
        throw new ApiError('User not found in database', 404);
      }

      res.json({
        success: true,
        data: user.toJSON(),
        message: 'Token is valid',
      });
    }
  })
);

export default router;