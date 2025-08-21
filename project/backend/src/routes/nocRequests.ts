import { Router } from 'express';
import { NOCRequest, Project } from '../models';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { ApiError } from '../types';
import { logger } from '../config/logger';
import { EmailService } from '../services/emailService';

const router = Router();

/**
 * POST /api/noc-requests
 * Create a new NOC request for completion certificate
 */
router.post('/',
  authenticate,
  authorize('MENTOR'),
  asyncHandler(async (req, res) => {
    const { internId, projectId } = req.body;
    const mentorId = req.user?.empId;

    // Add debugging
    logger.info(`NOC request received: internId=${internId}, projectId=${projectId}, mentorId=${mentorId}`);

    if (!mentorId) {
      return res.status(401).json({
        success: false,
        message: 'Mentor ID not found'
      });
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required'
      });
    }

    if (!internId) {
      return res.status(400).json({
        success: false,
        message: 'Intern ID is required'
      });
    }

    // Find the project to get details
    const project = await Project.findById(projectId);
    logger.info(`Project lookup result: ${project ? 'Found' : 'Not found'}`);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    logger.info(`Project details: mentorId=${project.mentorId}, status=${project.status}, internId=${project.internId}`);

    // Check if project belongs to the mentor
    if (project.mentorId !== mentorId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Project does not belong to this mentor'
      });
    }

    // Check if project is approved or under review
    if (project.status !== 'Approved' && project.status !== 'Under Review') {
      return res.status(400).json({
        success: false,
        message: 'Project must be approved or under review to request NOC'
      });
    }

    // Check if NOC request already exists for this intern
    const existingRequest = await NOCRequest.findOne({
      internId: internId, // Use the internId from request body (human-readable ID)
      status: { $in: ['Pending', 'Approved'] }
    });

    logger.info(`Existing NOC request check: ${existingRequest ? 'Found existing request' : 'No existing request'}`);
    
    if (existingRequest) {
      logger.info(`Existing NOC request details: internId=${existingRequest.internId}, status=${existingRequest.status}, mentorId=${existingRequest.mentorId}`);
      return res.status(400).json({
        success: false,
        message: 'NOC request already exists for this intern'
      });
    }

    // Create NOC request - Automatically approved for Scenario 2
    const nocRequest = new NOCRequest({
      internId: internId, // Use the internId from request body (human-readable ID)
      internName: project.internName,
      mentorId: mentorId,
      mentorName: project.mentorName,
      department: project.department,
      projectTitle: project.projectTitle,
      projectStatus: project.status,
      requestDate: new Date(),
      status: 'Approved', // Automatically approved
      approvedBy: 'MENTOR_AUTO_APPROVAL',
      approvedDate: new Date()
    });

    await nocRequest.save();

    logger.info(`NOC request created for intern: ${project.internId} by mentor: ${mentorId}`);

    // Send email notification to L&D team about NOC request
    try {
      // Send email notification to IOCLAdmin
      const adminEmail = 'harsh17215@gmail.com';

      await EmailService.sendNOCRequestNotification(
        [adminEmail], // Send to IOCLAdmin
        nocRequest.internName,
        nocRequest.internId,
        nocRequest.mentorName,
        req.user?.email || 'mentor@indianoil.in',
        nocRequest.department,
        nocRequest.projectTitle,
        new Date()
      );
      
      logger.info(`NOC request notification email sent to IOCLAdmin ${adminEmail}`);
    } catch (emailError) {
      logger.error('Failed to send NOC request notification email:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      success: true,
      message: 'NOC request submitted successfully',
      data: nocRequest
    });
  })
);

/**
 * GET /api/noc-requests
 * Get NOC requests based on user role
 */
router.get('/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status, department } = req.query;
    
    let filter: any = {};
    
    if (status) {
      filter.status = status;
    }
    
    if (department) {
      filter.department = department;
    }

    // If user is a mentor, only show their own NOC requests
    if (req.user?.role === 'MENTOR') {
      filter.mentorId = req.user.empId;
    }
    // If user is ADMIN, show all NOC requests
    // If user is not ADMIN or MENTOR, return empty array

    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'MENTOR') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    const nocRequests = await NOCRequest.find(filter)
      .sort({ createdAt: -1 });

    logger.info(`GET /api/noc-requests: Found ${nocRequests.length} NOC requests for user role ${req.user?.role}`);
    logger.info(`Filter used: ${JSON.stringify(filter)}`);
    
    // Log each NOC request for debugging
    nocRequests.forEach((request, index) => {
      logger.info(`NOC Request ${index + 1}: internId=${request.internId}, status=${request.status}, mentorId=${request.mentorId}`);
    });

    res.json({
      success: true,
      data: nocRequests
    });
  })
);

/**
 * GET /api/noc-requests/mentor/:mentorId
 * Get all NOC requests for a specific mentor
 */
router.get('/mentor/:mentorId',
  authenticate,
  authorize('MENTOR'),
  asyncHandler(async (req, res) => {
    const { mentorId } = req.params;
    
    // Check if mentor is accessing their own requests
    if (req.user?.empId !== mentorId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Can only view own NOC requests'
      });
    }

    const nocRequests = await NOCRequest.find({ mentorId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: nocRequests
    });
  })
);

/**
 * PUT /api/noc-requests/:id/approve
 * Approve an NOC request (ADMIN only)
 */
router.put('/:id/approve',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { approvedBy } = req.body;

    const nocRequest = await NOCRequest.findById(id);
    if (!nocRequest) {
      return res.status(404).json({
        success: false,
        message: 'NOC request not found'
      });
    }

    if (nocRequest.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve NOC request with status: ${nocRequest.status}`
      });
    }

    nocRequest.status = 'Approved';
    nocRequest.approvedBy = approvedBy || req.user?.empId;
    nocRequest.approvedDate = new Date();

    await nocRequest.save();

    logger.info(`NOC request ${id} approved by ${req.user?.empId} for intern ${nocRequest.internId}`);

    res.json({
      success: true,
      message: 'NOC request approved successfully',
      data: nocRequest
    });
  })
);

/**
 * PUT /api/noc-requests/:id/status
 * Update NOC request status (for L&D team)
 */
router.put('/:id/status',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    const nocRequest = await NOCRequest.findById(id);
    if (!nocRequest) {
      return res.status(404).json({
        success: false,
        message: 'NOC request not found'
      });
    }

    nocRequest.status = status;
    
    if (status === 'Approved') {
      nocRequest.approvedBy = req.user?.empId;
      nocRequest.approvedDate = new Date();
    } else if (status === 'Rejected') {
      nocRequest.rejectionReason = rejectionReason;
    }

    await nocRequest.save();

    logger.info(`NOC request ${id} status updated to ${status} by ${req.user?.empId}`);

    res.json({
      success: true,
      message: `NOC request ${status.toLowerCase()} successfully`,
      data: nocRequest
    });
  })
);

/**
 * PUT /api/noc-requests/:id/certificate-sent
 * Mark certificate as sent (for L&D team)
 */
router.put('/:id/certificate-sent',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const nocRequest = await NOCRequest.findById(id);
    if (!nocRequest) {
      return res.status(404).json({
        success: false,
        message: 'NOC request not found'
      });
    }

    if (nocRequest.status !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'NOC request must be approved before marking certificate as sent'
      });
    }

    nocRequest.certificateSent = true;
    nocRequest.certificateSentDate = new Date();

    await nocRequest.save();

    logger.info(`Certificate marked as sent for NOC request ${id} by ${req.user?.empId}`);

    res.json({
      success: true,
      message: 'Certificate marked as sent successfully',
      data: nocRequest
    });
  })
);

export default router;
