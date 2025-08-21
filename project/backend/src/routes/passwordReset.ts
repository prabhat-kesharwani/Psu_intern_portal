import { Router } from 'express';
import { Intern, PasswordResetToken } from '../models';
import { validateBody } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiError } from '../types';
import { logger } from '../config/logger';
// import { EmailService } from '../services/emailService';
import passwordUtils from '../utils/passwordUtils';
import { z } from 'zod';

const router = Router();

// Validation schemas
const ForgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters long'),
});

/**
 * POST /api/password-reset/forgot
 * Request password reset (send reset email)
 */
router.post('/forgot',
  validateBody(ForgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body;

    // Find the intern by email
    const intern = await Intern.findOne({ email: email.toLowerCase() });
    
    if (!intern) {
      // Don't reveal if email exists or not for security
      logger.info(`Password reset requested for non-existent email: ${email}`);
      return res.json({
        success: true,
        message: 'If an account with this email exists, a password reset link has been sent.',
      });
    }

    // Check if there's already an active reset token
    const existingToken = await PasswordResetToken.findOne({
      internId: intern._id,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (existingToken) {
      logger.info(`Password reset already requested for ${email}, token expires at ${existingToken.expiresAt}`);
      return res.json({
        success: true,
        message: 'A password reset link has already been sent. Please check your email.',
      });
    }

    // Generate new reset token
    const resetToken = passwordUtils.generateResetToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    // Save reset token
    const passwordResetToken = new PasswordResetToken({
      internId: intern._id,
      token: resetToken,
      expiresAt,
      isUsed: false,
    });

    await passwordResetToken.save();

    // Send password reset email
    try {
      // const emailSent = await EmailService.sendPasswordReset(
      //   intern.email,
      //   intern.name,
      //   resetToken
      // );
      
      // if (emailSent) {
      //   logger.info(`Password reset email sent successfully to ${intern.email}`);
      // } else {
      //   logger.error(`Failed to send password reset email to ${intern.email}`);
      // }
      logger.info(`Password reset token generated for intern: ${intern.name}`);
    } catch (emailError) {
      logger.error('Failed to send password reset email:', emailError);
      // Don't fail the request if email fails
    }
  })
);

/**
 * POST /api/password-reset/reset
 * Reset password using token
 */
router.post('/reset',
  validateBody(ResetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body;

    // Validate password strength
    const passwordValidation = passwordUtils.validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet strength requirements',
        errors: passwordValidation.errors,
      });
    }

    // Find the reset token
    const resetToken = await PasswordResetToken.findOne({
      token,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    }).populate('internId');

    if (!resetToken) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.',
      });
    }

    // Hash the new password
    const hashedPassword = await passwordUtils.hashPassword(newPassword);

    // Update intern's password
    await Intern.findByIdAndUpdate(resetToken.internId, {
      password: hashedPassword,
    });

    // Mark token as used
    await PasswordResetToken.findByIdAndUpdate(resetToken._id, {
      isUsed: true,
    });

    // Send confirmation email
    try {
      // await EmailService.sendPasswordResetSuccess(
      //   (resetToken.internId as any).email,
      //   (resetToken.internId as any).name
      // );
      // logger.info(`Password reset success email sent to ${(resetToken.internId as any).email}`);
      logger.info(`Password reset successful for intern: ${(resetToken.internId as any).name}`);
    } catch (emailError) {
      logger.error('Failed to send password reset success email:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`Password reset successful for intern: ${(resetToken.internId as any).internId}`);

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  })
);

/**
 * GET /api/password-reset/verify/:token
 * Verify if a reset token is valid
 */
router.get('/verify/:token',
  asyncHandler(async (req, res) => {
    const { token } = req.params;

    const resetToken = await PasswordResetToken.findOne({
      token,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (!resetToken) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token.',
      });
    }

    res.json({
      success: true,
      message: 'Reset token is valid.',
      data: {
        token,
        expiresAt: resetToken.expiresAt,
      },
    });
  })
);

export default router;
