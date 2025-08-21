import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { MentorRequest } from '../models/MentorRequest';
import { Mentor } from '../models/Mentor';
import { Intern } from '../models/Intern';
import { HOD } from '../models/HOD';
import { EmailService } from '../services/emailService';
import { logger } from '../config/logger';
import { ApiError } from '../types';
import { User } from '../models/User';

const router = Router();

/**
 * GET /api/hod/mentor-requests
 * Get all pending mentor requests for the HOD's department
 */
router.get('/mentor-requests',
  authenticate,
  authorize('HOD'),
  asyncHandler(async (req, res) => {
    const hodId = req.user!._id;
    
    // Get HOD details to find their department
    const hod = await HOD.findById(hodId);
    if (!hod) {
      throw new ApiError('HOD not found', 404);
    }

    // Get all pending mentor requests for HOD's department
    const mentorRequests = await MentorRequest.find({
      hodId,
      internDepartment: hod.department,
      status: 'PENDING'
    }).populate('internId', 'name email phone institute course semester');

    res.json({
      success: true,
      data: mentorRequests
    });
  })
);

/**
 * GET /api/hod/available-mentors
 * Get all available mentors in the HOD's department
 */
router.get('/available-mentors',
  authenticate,
  authorize('HOD'),
  asyncHandler(async (req, res) => {
    const hodId = req.user!._id;
    
    // Get HOD details to find their department
    const hod = await HOD.findById(hodId);
    if (!hod) {
      throw new ApiError('HOD not found', 404);
    }

    // Get all mentors in HOD's department (without capacity restrictions)
    const availableMentors = await Mentor.find({
      department: hod.department
    }).select('name email phone experience currentInterns maxCapacity');

    res.json({
      success: true,
      data: availableMentors
    });
  })
);

/**
 * POST /api/hod/assign-mentor
 * Assign a mentor to an intern
 */
router.post('/assign-mentor',
  authenticate,
  authorize('HOD'),
  asyncHandler(async (req, res) => {
    const { mentorRequestId, mentorId, notes } = req.body;
    const hodId = req.user!._id;

    if (!mentorRequestId || !mentorId) {
      throw new ApiError('Mentor request ID and mentor ID are required', 400);
    }

    // Get the mentor request
    const mentorRequest = await MentorRequest.findById(mentorRequestId);
    if (!mentorRequest) {
      throw new ApiError('Mentor request not found', 404);
    }

    // Verify HOD owns this request
    if (mentorRequest.hodId.toString() !== hodId) {
      throw new ApiError('Unauthorized to modify this request', 403);
    }

    // Get mentor details
    const mentor = await Mentor.findById(mentorId);
    if (!mentor) {
      throw new ApiError('Mentor not found', 404);
    }

    // Check if mentor is available (removed capacity restriction)
    if (mentor.availability === 'UNAVAILABLE') {
      throw new ApiError('Mentor is not available', 400);
    }

    // Update mentor request status
    mentorRequest.status = 'approved';
    mentorRequest.assignedMentorId = mentor.empId;  // Store empId string, not MongoDB ObjectId
    mentorRequest.assignedMentorName = mentor.name;
    mentorRequest.assignedMentorEmail = mentor.email;
    mentorRequest.mentorAssignmentDate = new Date();

    await mentorRequest.save();

    // Update mentor capacity
    mentor.currentInterns += 1;
    // Removed capacity-based availability restriction
    await mentor.save();

    // Update intern status
    await Intern.findByIdAndUpdate(mentorRequest.internId, {
      status: 'ACTIVE'
    });

    // Create Assignment record for tracking active mentor-intern relationship
    try {
      const Assignment = require('../models/Assignment').Assignment;
      const newAssignment = new Assignment({
        internId: mentorRequest.internId,
        mentorId: mentor._id, // Use MongoDB ObjectId from Mentor model
        department: mentorRequest.department,
        assignedAt: new Date(),
        isActive: true
      });
      await newAssignment.save();
      logger.info(`Assignment record created for intern ${mentorRequest.internId} and mentor ${mentor.empId}`);
    } catch (assignmentError) {
      logger.error('Failed to create Assignment record:', assignmentError);
      // Don't fail the request if assignment creation fails
    }

    // Send email to L&D team about mentor assignment
    try {
      // Get L&D team member's email from User collection
      const ldTeamMember = await User.findOne({ empId: mentorRequest.ldTeamMemberId });
      const ldTeamMemberEmail = ldTeamMember?.email || '';
      
      if (ldTeamMemberEmail) {
        await EmailService.sendMentorAssignedToLD(
          ldTeamMemberEmail,
          mentorRequest.ldTeamMemberName,
          mentorRequest.internName,
          mentorRequest.internId,
          mentor.name,
          mentor.email,
          mentorRequest.department
        );
        logger.info(`Email notification sent to L&D team for mentor assignment`);
      } else {
        logger.warn(`L&D team member ${mentorRequest.ldTeamMemberName} has no email address`);
      }
    } catch (emailError) {
      logger.error('Failed to send email notification to L&D team:', emailError);
      // Don't fail the request if email fails
    }

    // Send email notification to assigned mentor
    try {
      // Get current mentor details from User collection to ensure we have the latest email
      const currentMentor = await User.findOne({ empId: mentor.empId });
      const currentMentorEmail = currentMentor?.email || mentor.email;
      
      logger.info(`🔍 DEBUG: Starting mentor assignment email notification to ${currentMentorEmail}`);
      logger.info(`🔍 DEBUG: Original mentorEmail from mentor object: ${mentor.email}`);
      logger.info(`🔍 DEBUG: Current mentorEmail from database: ${currentMentorEmail}`);
      
      // Get HOD details for the email signature
      const hod = await User.findById(hodId);
      const hodName = hod?.name || req.user!.name;
      const hodEmail = hod?.email || req.user!.email || `${req.user!.name.toLowerCase().replace(/\s+/g, '.')}@indianoil.in`;
      
      logger.info(`🔍 DEBUG: HOD details - Name: ${hodName}, Email: ${hodEmail}`);
      logger.info(`🔍 DEBUG: Mentor details - Name: ${mentor.name}, Email: ${currentMentorEmail}`);
      logger.info(`🔍 DEBUG: Intern details - Name: ${mentorRequest.internName}, ID: ${mentorRequest.internId}`);
      logger.info(`🔍 DEBUG: College field: ${mentorRequest.college}`);
      
      const emailResult = await EmailService.sendMentorAssignmentNotification(
        currentMentorEmail,
        mentor.name,
        mentorRequest.internName,
        mentorRequest.internId,
        mentorRequest.internEmail,
        mentorRequest.internPhone,
        mentorRequest.course,
        mentorRequest.institute,
        mentorRequest.college,
        mentorRequest.department,
        mentorRequest.startDate,
        mentorRequest.endDate,
        hodName,
        hodEmail
      );
      
      logger.info(`🔍 DEBUG: Email service result: ${emailResult}`);
      logger.info(`Email notification sent to assigned mentor ${currentMentorEmail} for mentor assignment`);
    } catch (emailError) {
      logger.error('Failed to send email notification to assigned mentor:', emailError);
      logger.error('🔍 DEBUG: Full error details:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`HOD ${req.user!.name} assigned mentor ${mentor.name} to intern ${mentorRequest.internName}`);

    res.json({
      success: true,
      message: 'Mentor assigned successfully',
      data: mentorRequest
    });
  })
);

/**
 * GET /api/hod/department-stats
 * Get department statistics for the HOD
 */
router.get('/department-stats',
  authenticate,
  authorize('HOD'),
  asyncHandler(async (req, res) => {
    const hodId = req.user!._id;
    
    // Get HOD details
    const hod = await HOD.findById(hodId);
    if (!hod) {
      throw new ApiError('HOD not found', 404);
    }

    // Get statistics
    const totalInterns = await Intern.countDocuments({ department: hod.department });
    const activeInterns = await Intern.countDocuments({ 
      department: hod.department, 
      status: 'ACTIVE' 
    });
    const pendingRequests = await MentorRequest.countDocuments({
      hodId,
      internDepartment: hod.department,
      status: 'PENDING'
    });
    const totalMentors = await Mentor.countDocuments({ department: hod.department });
    const availableMentors = await Mentor.countDocuments({
      department: hod.department,
      availability: 'AVAILABLE'
    });

    res.json({
      success: true,
      data: {
        department: hod.department,
        totalInterns,
        activeInterns,
        pendingRequests,
        totalMentors,
        availableMentors
      }
    });
  })
);

export default router;
