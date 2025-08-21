import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { MentorRequest } from '../models/MentorRequest';
import { HOD } from '../models/HOD';
import { Intern } from '../models/Intern';
import { EmailService } from '../services/emailService';
import { logger } from '../config/logger';
import { ApiError } from '../types';

const router = Router();

/**
 * POST /api/ld-team/create-mentor-request
 * Create a mentor request for an approved intern
 */
router.post('/create-mentor-request',
  authenticate,
  authorize('ADMIN', 'EMPLOYEE'), // L&D team members
  asyncHandler(async (req, res) => {
    const { internId, notes } = req.body;
    const requestedBy = req.user!._id;

    if (!internId) {
      throw new ApiError('Intern ID is required', 400);
    }

    // Get intern details
    const intern = await Intern.findById(internId);
    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    // Check if intern is approved
    if (intern.status !== 'APPROVED') {
      throw new ApiError('Intern must be approved before requesting mentor', 400);
    }

    // Check if mentor request already exists
    const existingRequest = await MentorRequest.findOne({ internId });
    if (existingRequest) {
      throw new ApiError('Mentor request already exists for this intern', 400);
    }

    // Find HOD for the intern's department
    const hod = await HOD.findOne({ 
      department: intern.department,
      isActive: true 
    });
    
    if (!hod) {
      throw new ApiError(`No HOD found for department: ${intern.department}`, 404);
    }

    // Send email to HOD requesting mentor assignment
    try {
      await EmailService.sendMentorRequestToHOD(
        hod.email,
        hod.name,
        intern.name,
        intern.internId,
        intern.department,
        req.user!.name,
        new Date().toLocaleDateString()
      );
      logger.info(`Email notification sent to HOD: ${hod.email}`);
    } catch (emailError) {
      logger.error('Failed to send email notification to HOD:', emailError);
      // Don't fail the request if email fails
    }

    // Create mentor request record
    const mentorRequest = new MentorRequest({
      internId: intern.internId,
      internName: intern.name,
      internEmail: intern.email,
      internPhone: intern.phone || 'N/A',
      course: intern.course || 'N/A',
      institute: intern.institute || 'N/A',
      department: intern.department,
      startDate: intern.startDate || new Date(),
      endDate: intern.endDate || new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000), // 6 months from now
      ldTeamMemberId: req.user!.empId,
      ldTeamMemberName: req.user!.name,
      hodId: hod.empId,
      hodName: hod.name,
      hodEmail: hod.email,
      requestNotes: notes,
      status: 'pending'
    });

    await mentorRequest.save();

    res.json({
      success: true,
      message: 'Mentor request submitted successfully',
      requestId: (mentorRequest._id as any).toString()
    });
  })
);

/**
 * GET /api/ld-team/mentor-requests
 * Get all mentor requests created by L&D team
 */
router.get('/mentor-requests',
  authenticate,
  authorize('ADMIN', 'EMPLOYEE'),
  asyncHandler(async (req, res) => {
    const requestedBy = req.user!._id;

    const mentorRequests = await MentorRequest.find({ requestedBy })
      .populate('internId', 'name email department status')
      .populate('hodId', 'name email department')
      .populate('assignedMentorId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: mentorRequests
    });
  })
);

/**
 * POST /api/ld-team/send-confirmation-letter
 * Send confirmation letter to intern after mentor assignment
 */
router.post('/send-confirmation-letter',
  authenticate,
  authorize('ADMIN', 'EMPLOYEE'),
  asyncHandler(async (req, res) => {
    const { mentorRequestId } = req.body;

    if (!mentorRequestId) {
      throw new ApiError('Mentor request ID is required', 400);
    }

    // Get mentor request
    const mentorRequest = await MentorRequest.findById(mentorRequestId)
      .populate('internId', 'name email department startDate endDate')
      .populate('assignedMentorId', 'name email phone');

    if (!mentorRequest) {
      throw new ApiError('Mentor request not found', 404);
    }

    if (mentorRequest.status !== 'approved') {
      throw new ApiError('Mentor must be assigned before sending confirmation', 400);
    }

    // Send confirmation letter to intern
    try {
      await EmailService.sendInternConfirmationLetter({
        internEmail: mentorRequest.internEmail,
        internName: mentorRequest.internName,
        internId: mentorRequest.internId,
        department: mentorRequest.department,
        startDate: mentorRequest.startDate.toLocaleDateString(),
        endDate: mentorRequest.endDate.toLocaleDateString(),
        mentorName: mentorRequest.assignedMentorName!,
        mentorEmail: mentorRequest.assignedMentorEmail!
      });

      // Update status to completed (though this should probably be a different field)
      // For now, we'll just log the confirmation
      logger.info(`Confirmation letter sent to intern ${mentorRequest.internName}`);
    } catch (error) {
      logger.error('Failed to send confirmation letter to intern:', error);
      throw new ApiError('Failed to send confirmation letter', 500);
    }

    res.json({
      success: true,
      message: 'Confirmation letter sent successfully'
    });
  })
);

export default router;
