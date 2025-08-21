import express from 'express';
import { EmailService } from '../services/emailService';
import { authenticate } from '../middleware/auth';
import { logger } from '../config/logger';

const router = express.Router();

/**
 * Send confirmation letter to intern
 * POST /api/email/send-confirmation-letter
 */
router.post('/send-confirmation-letter', authenticate, async (req, res) => {
  try {
    const { 
      internEmail, 
      internName, 
      internId, 
      department, 
      startDate, 
      endDate, 
      college,
      logoBase64,
      signatureBase64,
      stampBase64
    } = req.body;
    
    // Add debug logging
    logger.info(`🔍 DEBUG: Confirmation letter request received with data:`, {
      internEmail,
      internName,
      internId,
      department,
      startDate,
      endDate,
      college,
      hasLogo: !!logoBase64,
      hasSignature: !!signatureBase64,
      hasStamp: !!stampBase64
    });

    logger.info(`Attempting to send confirmation letter to ${internEmail} for intern ${internName}`);
    
    // Debug logging for image data
    logger.info(`Image data received:`, {
      hasLogo: !!logoBase64,
      hasSignature: !!signatureBase64,
      hasStamp: !!stampBase64,
      logoLength: logoBase64 ? logoBase64.length : 0,
      signatureLength: signatureBase64 ? signatureBase64.length : 0,
      stampLength: stampBase64 ? stampBase64.length : 0
    });

    // Validate required fields
    if (!internEmail || !internName || !internId || !department || !startDate || !endDate || !college) {
      logger.warn(`Missing required fields for confirmation letter:`, { internEmail, internName, internId, department, startDate, endDate, college });
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: internEmail, internName, internId, department, startDate, endDate, college'
      });
    }

    logger.info(`All required fields present, calling EmailService.sendConfirmationLetterAsPDF`);

    // Send confirmation letter
    const emailSent = await EmailService.sendConfirmationLetterAsPDF({
      internEmail,
      internName,
      internId,
      department,
      startDate,
      endDate,
      college,
      logoBase64,
      signatureBase64,
      stampBase64
    });

    if (emailSent) {
      logger.info(`Confirmation letter sent successfully to ${internEmail} for intern ${internName}`);
      return res.json({
        success: true,
        message: `Confirmation letter sent successfully to ${internEmail}`,
        data: {
          internEmail,
          internName,
          internId,
          department,
          startDate,
          endDate,
          college
        }
      });
    } else {
      logger.error(`Failed to send confirmation letter to ${internEmail} - EmailService returned false`);
      return res.status(500).json({
        success: false,
        message: 'Failed to send confirmation letter. Email service returned false.'
      });
    }
  } catch (error) {
    logger.error('Error sending confirmation letter:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while sending confirmation letter',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send completion certificate to intern
 * POST /api/email/send-completion-certificate
 */
router.post('/send-completion-certificate', authenticate, async (req, res) => {
  try {
        const {
      internId,
      internName,
      internEmail,
      internPhone,
      course,
      institute,
      college,
      department,
      projectTitle,
      startDate,
      endDate,
      mentorName,
      mentorEmail,
      mentorContact,
      hrName,
      hrEmail,
      hrContact,
      logoBase64,
      signatureBase64,
      stampBase64
    } = req.body;
    
    // Add debug logging
    logger.info(`🔍 DEBUG: Completion certificate request received with data:`, {
      internId,
      internName,
      internEmail,
      internPhone,
      course,
      institute,
      college,
      department,
      projectTitle,
      startDate,
      endDate,
      mentorName,
      mentorEmail,
      mentorContact,
      hrName,
      hrEmail,
      hrContact,
      hasLogo: !!logoBase64,
      hasSignature: !!signatureBase64,
      hasStamp: !!stampBase64
    });

    logger.info(`Attempting to send completion certificate to ${internEmail} for intern ${internName}`);
    
    // Debug logging for image data
    logger.info(`Image data received for completion certificate:`, {
      hasLogo: !!logoBase64,
      hasSignature: !!signatureBase64,
      hasStamp: !!stampBase64,
      logoLength: logoBase64 ? logoBase64.length : 0,
      signatureLength: signatureBase64 ? signatureBase64.length : 0,
      stampLength: stampBase64 ? stampBase64.length : 0
    });

    // Validate required fields
    if (!internEmail || !internName || !internId || !college || !startDate || !endDate || 
        !mentorName || !mentorEmail || !mentorContact || !projectTitle || 
        !hrName || !hrEmail || !hrContact) {
      logger.warn(`Missing required fields for completion certificate:`, req.body);
      return res.status(400).json({
        success: false,
        message: 'Missing required fields for completion certificate'
      });
    }

    logger.info(`All required fields present, calling EmailService.sendCompletionCertificate`);

    // Send completion certificate
    const emailSent = await EmailService.sendCompletionCertificate({
      internEmail,
      internName,
      internId,
      college,
      startDate,
      endDate,
      mentorName,
      mentorEmail,
      mentorContact,
      projectTitle,
      hrName,
      hrEmail,
      hrContact,
      logoBase64,
      signatureBase64,
      stampBase64
    });

    if (emailSent) {
      logger.info(`Completion certificate sent successfully to ${internEmail} for intern ${internName}`);
      return res.json({
        success: true,
        message: `Completion certificate sent successfully to ${internEmail}`,
        data: {
          internId,
          internName,
          internEmail,
          internPhone,
          course,
          college,
          department,
          projectTitle,
          startDate,
          endDate,
          mentorName,
          mentorEmail,
          mentorContact,
          hrName,
          hrEmail,
          hrContact
        }
      });
    } else {
      logger.error(`Failed to send completion certificate to ${internEmail} - EmailService returned false`);
      return res.status(500).json({
        success: false,
        message: 'Failed to send completion certificate. Email service returned false.'
      });
    }
  } catch (error) {
    logger.error('Error sending completion certificate:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while sending completion certificate',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
