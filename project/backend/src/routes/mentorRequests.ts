import express from 'express';
import { MentorRequest } from '../models/MentorRequest';
import { User } from '../models/User';
import { EmailService } from '../services/emailService';
import { logger } from '../config/logger';
import { authenticate } from '../middleware/auth';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { Meeting } from '../models/Meeting';
import { Intern } from '../models/Intern'; // Added import for Intern
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { UPLOAD_DIR } from '../config/env';

const router = express.Router();

// Configure multer for project file uploads
const projectStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(UPLOAD_DIR, 'projects');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `project-${timestamp}${ext}`;
    cb(null, filename);
  },
});

const projectUpload = multer({
  storage: projectStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow PDF files only for projects
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed for project submissions'));
    }
  },
});

// Get all mentor requests (Admin access)
router.get('/', authenticate, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only admins can view all mentor requests.'
      });
    }

    const { status, department } = req.query;

    let query: any = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (department) {
      query.department = department;
    }

    const mentorRequests = await MentorRequest.find(query)
      .sort({ createdAt: -1 });

    logger.info(`Admin retrieved ${mentorRequests.length} mentor requests`);
    res.json({ success: true, data: mentorRequests });
  } catch (error) {
    logger.error('Error retrieving all mentor requests:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor requests' });
  }
});

// Get mentor requests by internId (for non-admin users)
router.get('/by-intern/:internId', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;
    const { status } = req.query;

    let query: any = { internId };
    if (status && status !== 'all') {
      query.status = status;
    }

    const mentorRequests = await MentorRequest.find(query)
      .sort({ createdAt: -1 });

    logger.info(`Retrieved ${mentorRequests.length} mentor requests for intern: ${internId}`);
    
    // Add debug logging to see what data is being returned
    if (mentorRequests.length > 0) {
      logger.info(`🔍 DEBUG: First mentor request data:`, {
        internId: mentorRequests[0].internId,
        college: mentorRequests[0].college,
        status: mentorRequests[0].status,
        department: mentorRequests[0].department
      });
    }
    
    res.json({ success: true, data: mentorRequests });
  } catch (error) {
    logger.error('Error retrieving mentor requests by internId:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor requests' });
  }
});

// Get all mentor requests for HOD
router.get('/hod/:department', authenticate, async (req, res) => {
  try {
    const { department } = req.params;
    const { status } = req.query;

    let query: any = { department };
    if (status && status !== 'all') {
      query.status = status;
    }

    const mentorRequests = await MentorRequest.find(query)
      .sort({ createdAt: -1 });

    logger.info(`HOD retrieved ${mentorRequests.length} mentor requests for department: ${department}`);
    res.json({ success: true, data: mentorRequests });
  } catch (error) {
    logger.error('Error retrieving mentor requests for HOD:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor requests' });
  }
});

// Get all mentor requests for L&D team member
router.get('/ld-team/:ldTeamMemberId', authenticate, async (req, res) => {
  try {
    const { ldTeamMemberId } = req.params;
    const { status } = req.query;

    let query: any = { ldTeamMemberId };
    if (status && status !== 'all') {
      query.status = status;
    }

    const mentorRequests = await MentorRequest.find(query)
      .sort({ createdAt: -1 });

    logger.info(`L&D team member retrieved ${mentorRequests.length} mentor requests`);
    res.json({ success: true, data: mentorRequests });
  } catch (error) {
    logger.error('Error retrieving mentor requests for L&D team:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor requests' });
  }
});

// Create new mentor request (L&D team)
router.post('/', authenticate, async (req, res) => {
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
      startDate,
      endDate,
      requestNotes
    } = req.body;

    // Get current user (L&D team member)
    const currentUser = req.user as any;
    
    // Find the intern to get their MongoDB _id
    const intern = await Intern.findOne({ internId });
    if (!intern) {
      return res.status(404).json({
        success: false,
        message: `Intern with ID ${internId} not found`
      });
    }
    
    // Find HOD for the department
    const hod = await User.findOne({ 
      role: 'HOD', 
      department: department 
    });

    if (!hod) {
      return res.status(404).json({ 
        success: false, 
        message: `No HOD found for department: ${department}` 
      });
    }

    // Create mentor request
    const mentorRequest = new MentorRequest({
      internId,
      internMongoId: intern._id,  // Add the MongoDB ObjectId
      internName,
      internEmail,
      internPhone,
      course,
      institute,
      college,
      department,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      ldTeamMemberId: currentUser.empId,
      ldTeamMemberName: currentUser.name,
      hodId: hod.empId,
      hodName: hod.name,
      hodEmail: hod.email,
      requestNotes,
      status: 'pending'
    });
    
    // Add debug logging for the created mentor request
    logger.info(`🔍 DEBUG: Created mentor request with college field:`, {
      internId,
      college,
      department,
      status: 'pending'
    });

    await mentorRequest.save();

    // Send email notification to HOD
    try {
      if (hod.email) {
        await EmailService.sendMentorRequestToHOD(
          hod.email,
          hod.name,
          internName,
          internId,
          department,
          currentUser.name,
          new Date().toLocaleDateString()
        );
        logger.info(`Email notification sent to HOD: ${hod.email}`);
      } else {
        logger.warn(`HOD ${hod.name} has no email address, skipping notification`);
      }
    } catch (emailError) {
      logger.error('Failed to send email notification to HOD:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`Mentor request created successfully for intern: ${internName} (${internId})`);
    res.status(201).json({ 
      success: true, 
      message: 'Mentor request created successfully',
      data: mentorRequest 
    });
  } catch (error) {
    logger.error('Error creating mentor request:', error);
    res.status(500).json({ success: false, message: 'Failed to create mentor request' });
  }
});

// Assign mentor to request (HOD)
router.put('/:requestId/assign', authenticate, async (req, res) => {
  try {
    const { requestId } = req.params;
    const { mentorId, mentorName, mentorEmail } = req.body;

    // Validate required fields
    if (!mentorId || !mentorName || !mentorEmail) {
      return res.status(400).json({
        success: false,
        message: 'mentorId, mentorName, and mentorEmail are required'
      });
    }

    // Get current user (HOD)
    const currentUser = req.user as any;

    // Find the mentor request
    const mentorRequest = await MentorRequest.findById(requestId);
    if (!mentorRequest) {
      return res.status(404).json({ 
        success: false, 
        message: 'Mentor request not found' 
      });
    }

    // Verify HOD is authorized for this department
    if (mentorRequest.department !== currentUser.department) {
      return res.status(403).json({ 
        success: false, 
        message: 'You are not authorized to assign mentors for this department' 
      });
    }

    // Update mentor request
    mentorRequest.assignedMentorId = mentorId;
    mentorRequest.assignedMentorName = mentorName;
    mentorRequest.assignedMentorEmail = mentorEmail;
    mentorRequest.status = 'approved';
    mentorRequest.mentorAssignmentDate = new Date();

    await mentorRequest.save();

    // Create Assignment record for tracking active mentor-intern relationship
    try {
      const Assignment = require('../models/Assignment').Assignment;
      const Mentor = require('../models/Mentor').Mentor;
      
      // Get mentor's MongoDB ObjectId
      const mentor = await Mentor.findOne({ empId: mentorId });
      if (mentor) {
        const newAssignment = new Assignment({
          internId: mentorRequest.internId,
          mentorId: mentor._id, // Use MongoDB ObjectId from Mentor model
          department: mentorRequest.department,
          assignedAt: new Date(),
          isActive: true
        });
        await newAssignment.save();
        logger.info(`Assignment record created for intern ${mentorRequest.internId} and mentor ${mentorId}`);
      } else {
        logger.warn(`Mentor not found in Mentor collection for empId: ${mentorId}`);
      }
    } catch (assignmentError) {
      logger.error('Failed to create Assignment record:', assignmentError);
      // Don't fail the request if assignment creation fails
    }

    // Send email notification to L&D team
    try {
      // Get L&D team member's email from User collection
      const ldTeamMember = await User.findOne({ empId: mentorRequest.ldTeamMemberId });
      const ldTeamMemberEmail = ldTeamMember?.email || '';
      
      await EmailService.sendMentorAssignedToLD(
        ldTeamMemberEmail,
        mentorRequest.ldTeamMemberName,
        mentorRequest.internName,
        mentorRequest.internId,
        mentorName,
        mentorEmail,
        mentorRequest.department
      );
      logger.info(`Email notification sent to L&D team for mentor assignment`);
    } catch (emailError) {
      logger.error('Failed to send email notification to L&D team:', emailError);
      // Don't fail the request if email fails
    }

    // Send email notification to assigned mentor
    try {
      // Get current mentor details from User collection to ensure we have the latest email
      const currentMentor = await User.findOne({ empId: mentorId });
      const currentMentorEmail = currentMentor?.email || mentorEmail;
      
      logger.info(`🔍 DEBUG: Starting mentor assignment email notification to ${currentMentorEmail}`);
      logger.info(`🔍 DEBUG: Original mentorEmail from request: ${mentorEmail}`);
      logger.info(`🔍 DEBUG: Current mentorEmail from database: ${currentMentorEmail}`);
      
      // Get HOD details for the email signature
      const hod = await User.findOne({ empId: currentUser.empId });
      const hodName = hod?.name || currentUser.name;
      const hodEmail = hod?.email || currentUser.email;
      
      logger.info(`🔍 DEBUG: HOD details - Name: ${hodName}, Email: ${hodEmail}`);
      logger.info(`🔍 DEBUG: Mentor details - Name: ${mentorName}, Email: ${currentMentorEmail}`);
      logger.info(`🔍 DEBUG: Intern details - Name: ${mentorRequest.internName}, ID: ${mentorRequest.internId}`);
      logger.info(`🔍 DEBUG: College field: ${mentorRequest.college}`);
      
      const emailResult = await EmailService.sendMentorAssignmentNotification(
        currentMentorEmail,
        mentorName,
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

    logger.info(`Mentor assigned successfully: ${mentorName} for intern: ${mentorRequest.internName}`);
    res.json({ 
      success: true, 
      message: 'Mentor assigned successfully',
      data: mentorRequest 
    });
  } catch (error) {
    logger.error('Error assigning mentor:', error);
    res.status(500).json({ success: false, message: 'Failed to assign mentor' });
  }
});

// Reject mentor request (HOD)
router.put('/:requestId/reject', authenticate, async (req, res) => {
  try {
    const { requestId } = req.params;
    const { rejectionReason } = req.body;

    // Get current user (HOD)
    const currentUser = req.user as any;

    // Find the mentor request
    const mentorRequest = await MentorRequest.findById(requestId);
    if (!mentorRequest) {
      return res.status(404).json({ 
        success: false, 
        message: 'Mentor request not found' 
      });
    }

    // Verify HOD is authorized for this department
    if (mentorRequest.department !== currentUser.department) {
      return res.status(403).json({ 
        success: false, 
        message: 'You are not authorized to reject mentors for this department' 
      });
    }

    // Update mentor request
    mentorRequest.status = 'rejected';
    mentorRequest.rejectionReason = rejectionReason;

    await mentorRequest.save();

    // Send email notification to L&D team
    try {
      // Get L&D team member's email from User collection
      const ldTeamMember = await User.findOne({ empId: mentorRequest.ldTeamMemberId });
      const ldTeamMemberEmail = ldTeamMember?.email || '';
      
      await EmailService.sendMentorRequestRejectedToLD(
        ldTeamMemberEmail,
        mentorRequest.ldTeamMemberName,
        mentorRequest.internName,
        mentorRequest.internId,
        mentorRequest.department,
        rejectionReason,
        currentUser.name
      );
      logger.info(`Email notification sent to L&D team for rejected request`);
    } catch (emailError) {
      logger.error('Failed to send email notification to L&D team:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`Mentor request rejected for intern: ${mentorRequest.internName}`);
    res.json({ 
      success: true, 
      message: 'Mentor request rejected successfully',
      data: mentorRequest 
    });
  } catch (error) {
    logger.error('Error rejecting mentor request:', error);
    res.status(500).json({ success: false, message: 'Failed to reject mentor request' });
  }
});

// Get mentor request statistics for HOD
router.get('/stats/:department', authenticate, async (req, res) => {
  try {
    const { department } = req.params;

    const stats = await MentorRequest.aggregate([
      { $match: { department } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalRequests = await MentorRequest.countDocuments({ department });
    const pendingRequests = await MentorRequest.countDocuments({ department, status: 'pending' });
    const approvedRequests = await MentorRequest.countDocuments({ department, status: 'approved' });
    const rejectedRequests = await MentorRequest.countDocuments({ department, status: 'rejected' });

    const responseStats = {
      totalRequests,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      breakdown: stats
    };

    logger.info(`Retrieved statistics for department: ${department}`);
    res.json({ success: true, data: responseStats });
  } catch (error) {
    logger.error('Error retrieving mentor request statistics:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve statistics' });
  }
});

// Get interns assigned to a specific mentor
router.get('/mentor/:mentorId/interns', authenticate, async (req, res) => {
  try {
    const { mentorId } = req.params;

    // Add debug logging
    logger.info(`DEBUG: Mentor interns route hit for mentorId: ${mentorId}`);
    logger.info(`DEBUG: Current user: ${req.user?.empId}, role: ${req.user?.role}`);

    // Verify the current user is the mentor or admin
    if (req.user?.role === 'MENTOR' && req.user?.empId !== mentorId) {
      return res.status(403).json({ 
        success: false, 
        message: 'You can only view your own assigned interns' 
      });
    }

    // Add debug logging for the query
    logger.info(`DEBUG: Searching for MentorRequest with assignedMentorId: ${mentorId} and status: approved`);
    
    // Find actual intern assignments for this mentor
    const assignments = await MentorRequest.find({
      assignedMentorId: mentorId,
      status: 'approved'
    }).select('_id internId internName internEmail internPhone course institute department startDate endDate requestDate assignedMentorName mentorAssignmentDate');

    logger.info(`DEBUG: Found ${assignments.length} assignments for mentor ${mentorId}`);
    logger.info(`DEBUG: Assignment details:`, assignments.map(a => ({ id: a._id, internId: a.internId, internName: a.internName, assignedMentorId: a.assignedMentorId, status: a.status })));

    logger.info(`Retrieved ${assignments.length} interns assigned to mentor: ${mentorId}`);
    res.json({ success: true, data: assignments });
  } catch (error) {
    logger.error('Error retrieving mentor interns:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor interns' });
  }
});

// Get projects for a specific mentor
router.get('/mentor/:mentorId/projects', authenticate, async (req, res) => {
  try {
    const { mentorId } = req.params;
    
    logger.info(`DEBUG: Mentor projects route hit for mentorId: ${mentorId}`);
    logger.info(`DEBUG: Current user: ${req.user?.empId}, role: ${req.user?.role}`);

    // Verify the current user is the mentor or admin
    if (req.user?.role === 'MENTOR' && req.user?.empId !== mentorId) {
      return res.status(403).json({ 
        success: false, 
        message: 'You can only view your own projects' 
      });
    }

    // Add debug logging for the query
    logger.info(`DEBUG: Searching for projects with mentorId: ${mentorId}`);
    
    const projects = await Project.find({ mentorId }).sort({ submissionDate: -1 });
    
    // Enhance projects with missing data from MentorRequest if needed
    const enhancedProjects = await Promise.all(projects.map(async (project) => {
      // If project is missing required fields, try to populate them
      if (!project.internName || !project.department || !project.mentorName) {
        logger.info(`DEBUG: Project ${project._id} missing fields, attempting to populate from MentorRequest`);
        
        try {
          // Find the mentor request for this project
          const mentorRequest = await MentorRequest.findOne({
            internId: project.internId,
            assignedMentorId: project.mentorId,
            status: 'approved'
          });
          
          if (mentorRequest) {
            logger.info(`DEBUG: Found mentor request for project ${project._id}, updating missing fields`);
            
            // Update the project with missing fields
            const updateData: any = {};
            if (!project.internName) updateData.internName = mentorRequest.internName;
            if (!project.department) updateData.department = mentorRequest.department;
            if (!project.mentorName) updateData.mentorName = mentorRequest.assignedMentorName;
            
            if (Object.keys(updateData).length > 0) {
              await Project.findByIdAndUpdate(project._id, updateData);
              logger.info(`DEBUG: Updated project ${project._id} with fields:`, updateData);
            }
            
            // Return enhanced project
            return {
              ...project.toObject(),
              ...updateData
            };
          }
        } catch (error) {
          logger.error(`DEBUG: Error populating project ${project._id}:`, error);
        }
      }
      
      return project;
    }));
    
    logger.info(`DEBUG: Found ${projects.length} projects for mentor ${mentorId}`);
    logger.info(`DEBUG: Project details:`, enhancedProjects.map(p => ({ 
      id: p._id, 
      title: p.projectTitle, 
      mentorId: p.mentorId, 
      internId: p.internId,
      internName: p.internName,
      department: p.department,
      fileUrl: p.fileUrl
    })));

    logger.info(`Retrieved ${projects.length} projects for mentor: ${mentorId}`);
    res.json({ success: true, data: enhancedProjects });
  } catch (error) {
    logger.error('Error retrieving mentor projects:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve mentor projects' });
  }
});

// Get tasks for a specific mentor
router.get('/mentor/:mentorId/tasks', authenticate, async (req, res) => {
  logger.info(`DEBUG: Tasks route hit for mentor ${req.params.mentorId}`);
  try {
    const { mentorId } = req.params;

    // Verify the current user is the mentor or admin
    if (req.user?.role === 'MENTOR' && req.user?.empId !== mentorId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view tasks assigned by you'
      });
    }

    const tasks = await Task.find({ mentorId }).sort({ assignedDate: -1 });

    logger.info(`Mentor ${mentorId} retrieved ${tasks.length} tasks.`);
    res.json({ success: true, data: tasks });
  } catch (error) {
    logger.error(`Error retrieving tasks for mentor ${req.params.mentorId}:`, error);
    res.status(500).json({ success: false, message: 'Failed to retrieve tasks' });
  }
});

// Get meetings for a specific mentor
router.get('/mentor/:mentorId/meetings', authenticate, async (req, res) => {
  try {
    const { mentorId } = req.params;

    // Verify the current user is the mentor or admin
    if (req.user?.role === 'MENTOR' && req.user?.empId !== mentorId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view meetings scheduled by you'
      });
    }

    const meetings = await Meeting.find({ mentorId }).sort({ date: 1 });

    logger.info(`Mentor ${mentorId} retrieved ${meetings.length} meetings.`);
    res.json({ success: true, data: meetings });
  } catch (error) {
    logger.error(`Error retrieving meetings for mentor ${req.params.mentorId}:`, error);
    res.status(500).json({ success: false, message: 'Failed to retrieve meetings' });
  }
});

// Get department mentors for HOD (moved to end to avoid route conflicts)
router.get('/department-mentors/:department', authenticate, async (req, res) => {
  try {
    const { department } = req.params;

    // Find all users with MENTOR role in the specified department
    const mentors = await User.find({ 
      role: 'MENTOR', 
      department: department 
    }).select('empId name email phone department');

    // Get actual intern assignments for each mentor
    const mentorsWithAssignments = await Promise.all(
      mentors.map(async (mentor) => {
        // Find actual intern assignments for this mentor
        const assignments = await MentorRequest.find({
          assignedMentorId: mentor.empId,
          status: 'approved'
        }).select('internName internId startDate endDate');

        // Format the assignments
        const internAssignments = assignments.map(assignment => ({
          internName: assignment.internName,
          internId: assignment.internId,
          startDate: assignment.startDate.toLocaleDateString(),
          endDate: assignment.endDate.toLocaleDateString()
        }));

        return {
          id: mentor.empId,
          name: mentor.name,
          email: mentor.email,
          phone: mentor.phone || 'N/A',
          experience: '5+ years', // This could come from a Mentor model in the future
          currentInterns: assignments.length,
          internAssignments: internAssignments
        };
      })
    );

    logger.info(`Retrieved ${mentorsWithAssignments.length} mentors for department: ${department}`);
    res.json({ success: true, data: mentorsWithAssignments });
  } catch (error) {
    logger.error('Error retrieving department mentors:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve department mentors' });
  }
});

// Get mentor request statistics for HOD
router.get('/stats/:department', authenticate, async (req, res) => {
  try {
    const { department } = req.params;

    const stats = await MentorRequest.aggregate([
      { $match: { department } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalRequests = await MentorRequest.countDocuments({ department });
    const pendingRequests = await MentorRequest.countDocuments({ department, status: 'pending' });
    const approvedRequests = await MentorRequest.countDocuments({ department, status: 'approved' });
    const rejectedRequests = await MentorRequest.countDocuments({ department, status: 'rejected' });

    const responseStats = {
      totalRequests,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      breakdown: stats
    };

    logger.info(`Retrieved statistics for department: ${department}`);
    res.json({ success: true, data: responseStats });
  } catch (error) {
    logger.error('Error retrieving mentor request statistics:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve statistics' });
  }
});



// Submit a new project (for interns)
router.post('/projects/submit', authenticate, projectUpload.single('file'), async (req, res) => {
  try {
    // Handle multer errors
    if ((req as any).fileValidationError) {
      return res.status(400).json({
        success: false,
        message: (req as any).fileValidationError
      });
    }
    
    // Only interns can submit projects
    if (req.user?.role !== 'INTERN') {
      return res.status(403).json({
        success: false,
        message: 'Only interns can submit projects'
      });
    }

    const {
      projectTitle,
      description
    } = req.body;
    
    // Handle file upload if present
    let fileUrl = null;
    if (req.file) {
      // File was uploaded via multer
      fileUrl = `/uploads/projects/${req.file.filename}`;
      logger.info(`DEBUG: File uploaded successfully: ${req.file.filename}, URL: ${fileUrl}`);
    } else {
      logger.info(`DEBUG: No file uploaded for project submission`);
    }
    
    logger.info(`DEBUG: Project submission data:`, {
      projectTitle,
      description,
      fileUrl,
      hasFile: !!req.file,
      fileDetails: req.file ? {
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      } : null
    });

    // Find the intern's assigned mentor
    logger.info(`DEBUG: Looking for mentor request for intern ${req.user.empId} with status 'approved'`);
    
    // First, verify the intern exists and get their details
    const intern = await Intern.findOne({ internId: req.user.empId });
    if (!intern) {
      logger.error(`DEBUG: Intern ${req.user.empId} not found in database`);
      return res.status(400).json({
        success: false,
        message: 'Intern record not found'
      });
    }

    // Find the mentor request that matches both internId AND the intern's actual MongoDB _id
    let mentorRequest = await MentorRequest.findOne({
      internId: req.user.empId,
      internMongoId: intern._id,  // Add this field to ensure uniqueness
      status: 'approved'
    });

    // If no mentor request found with internMongoId, fall back to the old format
    if (!mentorRequest) {
      logger.info(`DEBUG: No mentor request found with internMongoId, trying old format for intern ${req.user.empId}`);
      
      // Find ALL mentor requests for this internId to see what's happening
      const allMentorRequests = await MentorRequest.find({
        internId: req.user.empId,
        status: 'approved'
      });
      
      logger.info(`DEBUG: Found ${allMentorRequests.length} mentor requests for internId ${req.user.empId}:`, 
        allMentorRequests.map(mr => ({
          id: mr._id,
          assignedMentorId: mr.assignedMentorId,
          internMongoId: mr.internMongoId,
          internName: mr.internName
        }))
      );
      
      // Find the mentor request that matches the current intern's MongoDB _id
      mentorRequest = allMentorRequests.find(mr => 
        !mr.internMongoId || mr.internMongoId.toString() === intern._id.toString()
      ) || null;
      
      // If found in old format, migrate it to include internMongoId
      if (mentorRequest && !mentorRequest.internMongoId) {
        logger.info(`DEBUG: Migrating mentor request ${mentorRequest._id} to include internMongoId`);
        logger.info(`DEBUG: Before migration - internMongoId: ${mentorRequest.internMongoId}, intern._id: ${intern._id}`);
        
        mentorRequest.internMongoId = intern._id;
        await mentorRequest.save();
        
        logger.info(`DEBUG: After migration - internMongoId: ${mentorRequest.internMongoId}`);
        logger.info(`DEBUG: Successfully migrated mentor request ${mentorRequest._id}`);
      }
      
      // Clean up duplicate mentor requests for this intern
      if (allMentorRequests.length > 1) {
        logger.warn(`DEBUG: Found ${allMentorRequests.length} mentor requests for intern ${req.user.empId}, cleaning up duplicates`);
        
        // Keep only the mentor request that matches the current intern
        const duplicateRequests = allMentorRequests.filter(mr => {
          const mrId = (mr as any)._id?.toString();
          const mentorRequestId = (mentorRequest as any)._id?.toString();
          return mrId !== mentorRequestId;
        });
        
        for (const duplicate of duplicateRequests) {
          logger.warn(`DEBUG: Removing duplicate mentor request ${duplicate._id} assigned to ${duplicate.assignedMentorId}`);
          await MentorRequest.findByIdAndDelete(duplicate._id);
        }
        
        logger.info(`DEBUG: Cleaned up ${duplicateRequests.length} duplicate mentor requests`);
      }
    }

    if (!mentorRequest) {
      logger.error(`DEBUG: No approved mentor request found for intern ${req.user.empId} with MongoDB ID ${intern._id}`);
      return res.status(400).json({
        success: false,
        message: 'You must have an assigned mentor to submit a project'
      });
    }

    // Additional validation: Ensure the mentor request actually belongs to this intern
    // Only check if internMongoId exists (for new format)
    if (mentorRequest.internMongoId && mentorRequest.internMongoId.toString() !== intern._id.toString()) {
      logger.error(`DEBUG: Mentor request mismatch - internMongoId: ${mentorRequest.internMongoId}, actual intern _id: ${intern._id}`);
      return res.status(400).json({
        success: false,
        message: 'Invalid mentor assignment'
      });
    }

    // Validate that the mentor request has the required mentor assignment fields
    if (!mentorRequest.assignedMentorId || !mentorRequest.assignedMentorName) {
      logger.error(`DEBUG: Mentor request missing required fields: assignedMentorId=${mentorRequest.assignedMentorId}, assignedMentorName=${mentorRequest.assignedMentorName}`);
      return res.status(400).json({
        success: false,
        message: 'Mentor request is missing mentor assignment information'
      });
    }

    logger.info(`DEBUG: Found mentor request for intern ${req.user.empId}:`, {
      assignedMentorId: mentorRequest.assignedMentorId,
      assignedMentorName: mentorRequest.assignedMentorName,
      department: mentorRequest.department,
      status: mentorRequest.status,
      internMongoId: mentorRequest.internMongoId
    });

    // Create new project
    const newProject = new Project({
      internId: req.user.empId,
      internName: req.user.name,
      mentorId: mentorRequest.assignedMentorId,
      mentorName: mentorRequest.assignedMentorName,
      department: mentorRequest.department,
      projectTitle: projectTitle,  // Keep as projectTitle to match Project model
      description: description || 'No description provided',
      fileUrl: fileUrl || null,  // Ensure fileUrl is properly set
      status: 'Submitted'
    });

    logger.info(`DEBUG: Creating project with data:`, {
      internId: newProject.internId,
      internName: newProject.internName,
      mentorId: newProject.mentorId,
      mentorName: newProject.mentorName,
      department: newProject.department,
      projectTitle: newProject.projectTitle,
      fileUrl: newProject.fileUrl
    });

    await newProject.save();

    // Send email notification to mentor about project submission
    try {
      // Get mentor details for email
      const mentor = await User.findOne({ empId: mentorRequest.assignedMentorId });
      if (mentor && mentor.email) {
        await EmailService.sendProjectSubmissionNotification(
          mentor.email,
          mentor.name,
          newProject.internName,
          newProject.internId,
          newProject.projectTitle,
          new Date()
        );
        logger.info(`Project submission notification email sent to mentor ${mentor.email}`);
      }
    } catch (emailError) {
      logger.error('Failed to send project submission notification email:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`DEBUG: Project saved successfully with ID: ${newProject._id}`);
    logger.info(`DEBUG: Final project data:`, {
      _id: newProject._id,
      internId: newProject.internId,
      internName: newProject.internName,
      mentorId: newProject.mentorId,
      mentorName: newProject.mentorName,
      projectTitle: newProject.projectTitle,
      status: newProject.status,
      fileUrl: newProject.fileUrl
    });

    // Clean up existing projects that were assigned to the wrong mentor
    const existingProjects = await Project.find({ 
      internId: req.user.empId,
      mentorId: { $ne: mentorRequest.assignedMentorId }  // Projects assigned to different mentors
    });
    
    if (existingProjects.length > 0) {
      logger.warn(`DEBUG: Found ${existingProjects.length} existing projects assigned to wrong mentor, reassigning them`);
      
      for (const project of existingProjects) {
        logger.info(`DEBUG: Reassigning project ${project._id} from ${project.mentorId} to ${mentorRequest.assignedMentorId}`);
        
        // Add null checks to ensure the fields exist
        if (mentorRequest.assignedMentorId && mentorRequest.assignedMentorName) {
          project.mentorId = mentorRequest.assignedMentorId;
          project.mentorName = mentorRequest.assignedMentorName;
          await project.save();
        } else {
          logger.error(`DEBUG: Cannot reassign project - missing mentor information: assignedMentorId=${mentorRequest.assignedMentorId}, assignedMentorName=${mentorRequest.assignedMentorName}`);
        }
      }
      
      logger.info(`DEBUG: Successfully reassigned ${existingProjects.length} projects to correct mentor`);
    }

    logger.info(`Project submitted by intern ${req.user.empId} for mentor ${mentorRequest.assignedMentorId}`);
    res.json({ 
      success: true, 
      message: 'Project submitted successfully',
      data: newProject
    });
  } catch (error) {
    logger.error('Error submitting project:', error);
    res.status(500).json({ success: false, message: 'Failed to submit project' });
  }
});

// Update project status (for mentors)
router.put('/projects/:projectId/status', authenticate, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { status, feedback, grade, rejectionReason } = req.body;

    // Find the project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Verify the current user is the mentor assigned to this project
    if (req.user?.role === 'MENTOR' && req.user?.empId !== project.mentorId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update projects assigned to you'
      });
    }

    // Update project status
    project.status = status;
    if (feedback) project.feedback = feedback;
    if (grade) project.grade = grade;
    if (rejectionReason) project.rejectionReason = rejectionReason;

    await project.save();

    logger.info(`Project ${projectId} status updated to ${status} by mentor ${req.user?.empId}`);
    res.json({ 
      success: true, 
      message: 'Project status updated successfully',
      data: project
    });
  } catch (error) {
    logger.error('Error updating project status:', error);
    res.status(500).json({ success: false, message: 'Failed to update project status' });
  }
});

// ==================== TASK MANAGEMENT ====================

// Assign task to intern (mentor)
router.post('/tasks', authenticate, async (req, res) => {
  logger.info(`DEBUG: POST tasks route hit by user ${req.user?.empId}`);
  try {
    // Only mentors can assign tasks
    if (req.user?.role !== 'MENTOR') {
      return res.status(403).json({
        success: false,
        message: 'Only mentors can assign tasks'
      });
    }

    const {
      internId,
      internName,
      title,
      description,
      dueDate,
      priority
    } = req.body;

    // Create new task
    const newTask = new Task({
      internId,
      internName,
      mentorId: req.user.empId,
      mentorName: req.user.name,
      title,
      description,
      dueDate: new Date(dueDate),
      priority,
      assignedBy: req.user.name
    });

    await newTask.save();

    logger.info(`Task assigned by mentor ${req.user.empId} to intern ${internId}`);
    res.json({
      success: true,
      message: 'Task assigned successfully',
      data: newTask
    });
  } catch (error) {
    logger.error('Error assigning task:', error);
    res.status(500).json({ success: false, message: 'Failed to assign task' });
  }
});

// Get tasks for a specific intern
router.get('/intern/:internId/tasks', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;

    // Verify the current user is the intern or admin
    if (req.user?.role === 'INTERN' && req.user?.empId !== internId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own tasks'
      });
    }

    const tasks = await Task.find({ internId }).sort({ assignedDate: -1 });

    logger.info(`Intern ${internId} retrieved ${tasks.length} tasks.`);
    res.json({ success: true, data: tasks });
  } catch (error) {
    logger.error(`Error retrieving tasks for intern ${req.params.internId}:`, error);
    res.status(500).json({ success: false, message: 'Failed to retrieve tasks' });
  }
});

// Update task status (intern can mark as in progress/completed)
router.put('/tasks/:taskId/status', authenticate, async (req, res) => {
  try {
    const { taskId } = req.params;
    const { status, feedback } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Verify the current user is the intern assigned to this task
    if (req.user?.role === 'INTERN' && req.user?.empId !== task.internId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update tasks assigned to you'
      });
    }

    // Update task status
    task.status = status;
    if (feedback) task.feedback = feedback;
    if (status === 'Completed') {
      task.completedDate = new Date();
    }

    await task.save();

    logger.info(`Task ${taskId} status updated to ${status} by intern ${req.user?.empId}`);
    res.json({
      success: true,
      message: 'Task status updated successfully',
      data: task
    });
  } catch (error) {
    logger.error('Error updating task status:', error);
    res.status(500).json({ success: false, message: 'Failed to update task status' });
  }
});

// ==================== MEETING MANAGEMENT ====================

// Schedule meeting (mentor)
router.post('/meetings', authenticate, async (req, res) => {
  try {
    // Only mentors can schedule meetings
    if (req.user?.role !== 'MENTOR') {
      return res.status(403).json({
        success: false,
        message: 'Only mentors can schedule meetings'
      });
    }

    const {
      internId,
      internName,
      title,
      date,
      time,
      type,
      agenda,
      location,
      meetingLink
    } = req.body;

    // Create new meeting
    const newMeeting = new Meeting({
      internId,
      internName,
      mentorId: req.user.empId,
      mentorName: req.user.name,
      title,
      date: new Date(date),
      time,
      type,
      agenda,
      location,
      meetingLink
    });

    await newMeeting.save();

    // Send email notification to intern
    try {
      // Get intern details for email
      const intern = await Intern.findOne({ internId: internId });
      if (intern) {
        await EmailService.sendMeetingNotification(
          intern.email,
          intern.name,
          newMeeting.title,
          newMeeting.date,
          newMeeting.time,
          newMeeting.type,
          newMeeting.agenda || '',
          newMeeting.location || 'Virtual Meeting',
          newMeeting.meetingLink || '',
          req.user.name || 'Mentor',
          req.user.email || 'mentor@indianoil.in'
        );
        logger.info(`Meeting notification email sent to intern ${intern.email}`);
      }
    } catch (emailError) {
      logger.error('Failed to send meeting notification email:', emailError);
      // Don't fail the request if email fails
    }

    logger.info(`Meeting scheduled by mentor ${req.user.empId} with intern ${internId}`);
    res.json({
      success: true,
      message: 'Meeting scheduled successfully',
      data: newMeeting
    });
  } catch (error) {
    logger.error('Error scheduling meeting:', error);
    res.status(500).json({ success: false, message: 'Failed to schedule meeting' });
  }
});

// Get meetings for a specific mentor
router.get('/mentor/:mentorId/meetings', authenticate, async (req, res) => {
  try {
    const { mentorId } = req.params;

    // Verify the current user is the mentor or admin
    if (req.user?.role === 'MENTOR' && req.user?.empId !== mentorId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view meetings scheduled by you'
      });
    }

    const meetings = await Meeting.find({ mentorId }).sort({ date: 1 });

    logger.info(`Mentor ${mentorId} retrieved ${meetings.length} meetings.`);
    res.json({ success: true, data: meetings });
  } catch (error) {
    logger.error(`Error retrieving meetings for mentor ${req.params.mentorId}:`, error);
    res.status(500).json({ success: false, message: 'Failed to retrieve meetings' });
  }
});

// Get meetings for a specific intern
router.get('/intern/:internId/meetings', authenticate, async (req, res) => {
  try {
    const { internId } = req.params;

    // Verify the current user is the intern or admin
    if (req.user?.role === 'INTERN' && req.user?.empId !== internId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own meetings'
      });
    }

    const meetings = await Meeting.find({ internId }).sort({ date: 1 });

    logger.info(`Intern ${internId} retrieved ${meetings.length} meetings.`);
    res.json({ success: true, data: meetings });
  } catch (error) {
    logger.error(`Error retrieving meetings for intern ${req.params.internId}:`, error);
    res.status(500).json({ success: false, message: 'Failed to retrieve meetings' });
  }
});

// Update meeting status
router.put('/meetings/:meetingId/status', authenticate, async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { status, notes } = req.body;

    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Verify the current user is the mentor or intern for this meeting
    if (req.user?.role === 'MENTOR' && req.user?.empId !== meeting.mentorId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update meetings you scheduled'
      });
    }

    if (req.user?.role === 'INTERN' && req.user?.empId !== meeting.internId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update meetings you are part of'
      });
    }

    // Update meeting status
    meeting.status = status;
    if (notes) meeting.notes = notes;

    await meeting.save();

    logger.info(`Meeting ${meetingId} status updated to ${status} by ${req.user?.empId}`);
    res.json({
      success: true,
      message: 'Meeting status updated successfully',
      data: meeting
    });
  } catch (error) {
    logger.error('Error updating meeting status:', error);
    res.status(500).json({ success: false, message: 'Failed to update meeting status' });
  }
});

// ==================== CLEANUP ENDPOINTS ====================

// Clean up duplicate intern assignments (ADMIN only)
router.post('/cleanup-duplicates', authenticate, async (req, res) => {
  try {
    // Only admins can run cleanup
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can run cleanup operations'
      });
    }

    const { internId } = req.body;
    if (!internId) {
      return res.status(400).json({
        success: false,
        message: 'internId is required'
      });
    }

    logger.info(`ADMIN ${req.user.empId} starting cleanup for intern ${internId}`);

    // Find all mentor requests for this intern
    const mentorRequests = await MentorRequest.find({ 
      internId: internId,
      status: 'approved'
    });

    logger.info(`Found ${mentorRequests.length} mentor requests for intern ${internId}`);

    if (mentorRequests.length <= 1) {
      return res.json({
        success: true,
        message: 'No duplicates found',
        data: { mentorRequests: mentorRequests.length }
      });
    }

    // Find the intern to get their MongoDB _id
    const intern = await Intern.findOne({ internId });
    if (!intern) {
      return res.status(404).json({
        success: false,
        message: `Intern ${internId} not found`
      });
    }

    // Find the mentor request that matches the intern's actual MongoDB _id
    let correctMentorRequest = mentorRequests.find(mr => 
      !mr.internMongoId || mr.internMongoId.toString() === intern._id.toString()
    );

    if (!correctMentorRequest) {
      // If no match found, use the first one and update it
      correctMentorRequest = mentorRequests[0];
      logger.info(`No exact match found, using first mentor request: ${correctMentorRequest.assignedMentorId}`);
    }

    logger.info(`Keeping mentor request: ${correctMentorRequest._id} assigned to ${correctMentorRequest.assignedMentorId}`);

    // Update the correct mentor request to include internMongoId if missing
    if (!correctMentorRequest.internMongoId) {
      correctMentorRequest.internMongoId = intern._id;
      await correctMentorRequest.save();
      logger.info(`Updated mentor request with internMongoId: ${intern._id}`);
    }

    // Remove duplicate mentor requests
    const duplicateRequests = mentorRequests.filter(mr => 
      (mr as any)._id.toString() !== (correctMentorRequest as any)._id.toString()
    );

    logger.info(`Removing ${duplicateRequests.length} duplicate mentor requests`);

    for (const duplicate of duplicateRequests) {
      logger.info(`Removing duplicate: ${duplicate._id} assigned to ${duplicate.assignedMentorId}`);
      await MentorRequest.findByIdAndDelete(duplicate._id);
    }

    // Reassign existing projects to the correct mentor
    const existingProjects = await Project.find({ 
      internId: internId,
      mentorId: { $ne: correctMentorRequest.assignedMentorId }
    });

    if (existingProjects.length > 0) {
      logger.info(`Reassigning ${existingProjects.length} existing projects to correct mentor`);

      for (const project of existingProjects) {
        logger.info(`Reassigning project: ${project.projectTitle} from ${project.mentorId} to ${correctMentorRequest.assignedMentorId}`);
        
        // Add null checks to ensure the fields exist
        if (correctMentorRequest.assignedMentorId && correctMentorRequest.assignedMentorName) {
          project.mentorId = correctMentorRequest.assignedMentorId;
          project.mentorName = correctMentorRequest.assignedMentorName;
          await project.save();
        } else {
          logger.error(`Cannot reassign project - missing mentor information: assignedMentorId=${correctMentorRequest.assignedMentorId}, assignedMentorName=${correctMentorRequest.assignedMentorName}`);
        }
      }

      logger.info(`Successfully reassigned ${existingProjects.length} projects`);
    }

    // Get final state
    const finalMentorRequests = await MentorRequest.find({ 
      internId: internId,
      status: 'approved'
    });

    const projects = await Project.find({ 
      internId: internId,
      mentorId: correctMentorRequest.assignedMentorId
    });

    logger.info(`Cleanup completed for intern ${internId}`);

    res.json({
      success: true,
      message: 'Cleanup completed successfully',
      data: {
        internId,
        internName: correctMentorRequest.internName,
        correctMentorId: correctMentorRequest.assignedMentorId,
        correctMentorName: correctMentorRequest.assignedMentorName,
        mentorRequestsRemaining: finalMentorRequests.length,
        projectsReassigned: existingProjects.length,
        projectsForCorrectMentor: projects.length
      }
    });

  } catch (error) {
    logger.error('Error during cleanup:', error);
    res.status(500).json({ success: false, message: 'Failed to run cleanup' });
  }
});



export default router;
