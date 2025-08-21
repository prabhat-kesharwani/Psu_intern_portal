import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Intern, Application, Assignment, Mentor, Feedback, Project, Task, Meeting } from '../models';
import { authenticate, authorize, authorizeMentorAccess } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { CreateInternSchema, ApiError } from '../types';
import { logger } from '../config/logger';
import { z } from 'zod';

const router = Router();

// Query schema for filtering interns
const GetInternsQuerySchema = z.object({
  department: z.string().optional(),
  status: z.string().optional(),
  mentorId: z.string().optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
});

/**
 * POST /api/interns
 * Create a new intern record
 */
router.post('/',
  authenticate,
  authorize('ADMIN', 'EMPLOYEE'),
  validateBody(CreateInternSchema),
  asyncHandler(async (req, res) => {
    const internData = req.body;

    // Generate unique intern ID
    const internId = `IOCL-${Date.now().toString().slice(-6)}`;

    // Create intern record
    const intern = new Intern({
      ...internData,
      internId,
      documents: internData.documents || {},
    });
    await intern.save();

    // Create initial application record
    const application = new Application({
      internId: intern._id,
      status: 'SUBMITTED',
    });
    await application.save();

    logger.info(`New intern created: ${intern.name} (${intern.internId})`);

    res.status(201).json({
      success: true,
      data: intern,
      message: 'Intern created successfully',
    });
  })
);

/**
 * GET /api/interns
 * Get list of interns with filtering and pagination
 */
router.get('/',
  authenticate,
  validateQuery(GetInternsQuerySchema),
  asyncHandler(async (req, res) => {
    const { department, status, mentorId, page, limit } = req.query as any;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    
    if (department) {
      where.department = department;
    }
    
    if (status) {
      where.status = status;
    }

    // For mentors, only show their assigned interns
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (mentor) {
        const assignments = await Assignment.find({
          mentorId: mentor._id,
          isActive: true,
        }).select('internId');

        where._id = {
          $in: assignments.map(a => a.internId),
        };
      }
    }

    if (mentorId && req.user?.role === 'ADMIN') {
      const assignments = await Assignment.find({
        mentorId,
        isActive: true,
      }).select('internId');

      where._id = {
        $in: assignments.map(a => a.internId),
      };
    }

    // Get interns with pagination
    const [interns, total] = await Promise.all([
      Intern.find(where)
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .populate({
          path: 'applications',
          options: { sort: { createdAt: -1 }, limit: 1 },
        }),
      Intern.countDocuments(where),
    ]);

    // Fetch active assignments and populate mentor information for each intern
    const internsWithMentors = await Promise.all(
      interns.map(async (intern) => {
        const assignment = await Assignment.findOne({
          internId: intern._id,
          isActive: true
        }).populate({
          path: 'mentor',
          select: 'name empId department'
        });

        // If no assignment found, check MentorRequest for mentor information
        let mentorInfo = assignment?.mentor || null;
        if (!mentorInfo) {
          const MentorRequest = require('../models/MentorRequest').MentorRequest;
          const mentorRequest = await MentorRequest.findOne({
            internId: intern.internId,
            status: 'approved',
            assignedMentorId: { $exists: true, $ne: null }
          });
          
          if (mentorRequest && mentorRequest.assignedMentorId) {
            // Create a mock mentor object with the information from MentorRequest
            mentorInfo = {
              name: mentorRequest.assignedMentorName || 'Unknown',
              empId: mentorRequest.assignedMentorId,
              department: mentorRequest.department
            };
          }
        }

        // Create a new object with mentor info
        return {
          ...intern.toObject(),
          mentor: mentorInfo,
          assignment: assignment
        };
      })
    );

    res.json({
      success: true,
      data: {
        interns: internsWithMentors,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  })
);

/**
 * GET /api/interns/:id
 * Get intern by ID
 */
router.get('/:id',
  authenticate,
  authorizeMentorAccess,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const intern = await Intern.findById(id)
      .populate({
        path: 'assignments',
        match: { isActive: true },
        populate: {
          path: 'mentor',
          select: 'name empId department email phone',
        },
      })
      .populate({
        path: 'applications',
        options: { sort: { createdAt: -1 } },
      })
      .populate({
        path: 'feedback',
        populate: {
          path: 'mentor',
          select: 'name empId',
        },
        options: { sort: { createdAt: -1 } },
      })
      .populate({
        path: 'tasks',
        populate: {
          path: 'mentor',
          select: 'name empId',
        },
        options: { sort: { createdAt: -1 } },
      })
      .populate({
        path: 'projects',
        populate: {
          path: 'mentor',
          select: 'name empId',
        },
        options: { sort: { submittedAt: -1 } },
      })
      .populate({
        path: 'meetings',
        populate: {
          path: 'mentor',
          select: 'name empId',
        },
        options: { sort: { date: -1 } },
      });

    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    res.json({
      success: true,
      data: intern,
    });
  })
);

/**
 * PUT /api/interns/:id
 * Update intern information
 */
router.put('/:id',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updateData = { ...req.body };

    // Remove fields that shouldn't be updated directly
    delete updateData.internId;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const intern = await Intern.findByIdAndUpdate(id, updateData, { new: true });

    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    logger.info(`Intern updated: ${intern.name} (${intern.internId})`);

    res.json({
      success: true,
      data: intern,
      message: 'Intern updated successfully',
    });
  })
);

/**
 * DELETE /api/interns/:id
 * Hard delete intern and all related data
 */
router.delete('/:id',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Get intern details for logging
    const intern = await Intern.findById(id);
    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    const internId = intern.internId;
    const internName = intern.name;

    // Start a transaction to ensure all deletions happen together
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. Delete all tasks assigned to this intern
      const tasksDeleted = await Task.deleteMany({ internId: internId }, { session });
      logger.info(`Deleted ${tasksDeleted.deletedCount} tasks for intern ${internName}`);

      // 2. Delete all meetings scheduled with this intern
      const meetingsDeleted = await Meeting.deleteMany({ internId: internId }, { session });
      logger.info(`Deleted ${meetingsDeleted.deletedCount} meetings for intern ${internName}`);

      // 3. Delete all assignments for this intern (uses ObjectId)
      const assignmentsDeleted = await Assignment.deleteMany({ internId: id }, { session });
      logger.info(`Deleted ${assignmentsDeleted.deletedCount} assignments for intern ${internName}`);

      // 4. Delete all applications for this intern (uses ObjectId)
      const applicationsDeleted = await Application.deleteMany({ internId: id }, { session });
      logger.info(`Deleted ${applicationsDeleted.deletedCount} applications for intern ${internName}`);

      // 5. Delete all feedback given to this intern (uses ObjectId)
      const feedbackDeleted = await Feedback.deleteMany({ internId: id }, { session });
      logger.info(`Deleted ${feedbackDeleted.deletedCount} feedback records for intern ${internName}`);

      // 6. Delete all projects submitted by this intern
      const projectsDeleted = await Project.deleteMany({ internId: internId }, { session });
      logger.info(`Deleted ${projectsDeleted.deletedCount} projects for intern ${internName}`);

      // 7. Delete all mentor requests for this intern
      const MentorRequest = require('../models/MentorRequest').MentorRequest;
      const mentorRequestsDeleted = await MentorRequest.deleteMany({ internId: internId }, { session });
      logger.info(`Deleted ${mentorRequestsDeleted.deletedCount} mentor requests for intern ${internName}`);

      // 8. Delete all NOC requests for this intern
      const NOCRequest = require('../models/NOCRequest').NOCRequest;
      const nocRequestsDeleted = await NOCRequest.deleteMany({ internId: internId }, { session });
      logger.info(`Deleted ${nocRequestsDeleted.deletedCount} NOC requests for intern ${internName}`);

      // 9. Delete intern's user account if it exists
      const User = require('../models/User').User;
      const userDeleted = await User.deleteMany({ username: internId }, { session });
      logger.info(`Deleted ${userDeleted.deletedCount} user accounts for intern ${internName}`);

      // 10. Delete password reset tokens for this intern
      const PasswordResetToken = require('../models/PasswordResetToken').PasswordResetToken;
      const passwordTokensDeleted = await PasswordResetToken.deleteMany({ username: internId }, { session });
      logger.info(`Deleted ${passwordTokensDeleted.deletedCount} password reset tokens for intern ${internName}`);

      // 11. Update mentor currentInterns count if they had assignments
      if (assignmentsDeleted.deletedCount > 0) {
        const mentorIds = await Assignment.distinct('mentorId', { internId: id });
        for (const mentorId of mentorIds) {
          const currentAssignments = await Assignment.countDocuments({ mentorId, isActive: true });
          await Mentor.findByIdAndUpdate(mentorId, { currentInterns: currentAssignments }, { session });
        }
        logger.info(`Updated mentor intern counts for ${mentorIds.length} mentors`);
      }

      // 13. Finally, delete the intern record
      await Intern.findByIdAndDelete(id, { session });
      logger.info(`Deleted intern: ${internName} (${internId})`);

      // Commit the transaction
      await session.commitTransaction();
      logger.info(`Successfully completed hard deletion of intern ${internName} and all related data`);

      res.json({
        success: true,
        message: `Intern ${internName} and all related data deleted successfully`,
        deletedData: {
          tasks: tasksDeleted.deletedCount,
          meetings: meetingsDeleted.deletedCount,
          assignments: assignmentsDeleted.deletedCount,
          applications: applicationsDeleted.deletedCount,
          feedback: feedbackDeleted.deletedCount,
          projects: projectsDeleted.deletedCount,
          mentorRequests: mentorRequestsDeleted.deletedCount,
          nocRequests: nocRequestsDeleted.deletedCount,
          users: userDeleted.deletedCount,
          passwordTokens: passwordTokensDeleted.deletedCount
        }
      });

    } catch (error) {
      // Rollback the transaction on error
      await session.abortTransaction();
      logger.error(`Failed to delete intern ${internName}:`, error);
      throw new ApiError('Failed to delete intern and related data', 500);
    } finally {
      session.endSession();
    }
  })
);

/**
 * GET /api/interns/:id/documents
 * Get intern documents
 */
router.get('/:id/documents',
  authenticate,
  authorizeMentorAccess,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const intern = await Intern.findById(id).select('name internId documents');

    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    res.json({
      success: true,
      data: {
        internId: intern.internId,
        name: intern.name,
        documents: intern.documents,
      },
    });
  })
);

export default router;
