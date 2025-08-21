import { Router } from 'express';
import { Task, Assignment, Mentor, Intern } from '../models';
import { authenticate, authorize, authorizeMentorAccess } from '../middleware/auth';
import { validateBody } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { CreateTaskSchema, ApiError } from '../types';
import { logger } from '../config/logger';
import { EmailService } from '../services/emailService';
import { z } from 'zod';

const router = Router();

// Query schema for filtering tasks
const GetTasksQuerySchema = z.object({
  internId: z.string().optional(),
  mentorId: z.string().optional(),
  status: z.string().optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
});

/**
 * POST /api/tasks
 * Create a new task
 */
router.post('/',
  authenticate,
  authorize('ADMIN', 'MENTOR'),
  validateBody(CreateTaskSchema),
  asyncHandler(async (req, res) => {
    const { internId, title, description, dueDate, priority } = req.body;

    // Get mentor ID and name
    let mentorId: string;
    let mentorName: string;
    
    if (req.user!.role === 'ADMIN') {
      // For admin, we need to get the mentor ID from the request or assignment
      const assignment = await Assignment.findOne({
        internId,
        isActive: true,
      }).populate('mentor');
      
      if (!assignment) {
        throw new ApiError('No active mentor assignment found for this intern', 404);
      }
      
      mentorId = assignment.mentorId.toString();
      mentorName = assignment.mentor?.name || 'Unknown Mentor';
    } else {
      // For mentor, get their mentor record
      const mentor = await Mentor.findOne({ empId: req.user!.empId });
      
      if (!mentor) {
        throw new ApiError('Mentor record not found', 404);
      }
      
      mentorId = mentor._id.toString();
      mentorName = mentor.name;
    }

    // Verify intern exists and is assigned to this mentor
    const intern = await Intern.findOne({ internId: internId });

    if (!intern) {
      throw new ApiError('Intern not found', 404);
    }

    // Create task
    const task = new Task({
      internId: intern.internId, // Use the intern's internId field
      internName: intern.name,   // Add the intern's name
      mentorId,
      mentorName,                // Use the mentor's name
      title,
      description,
      dueDate,
      priority,
      assignedBy: req.user!.name || 'Unknown',
    });
    await task.save();

    // Send email notification to intern
    try {
      await EmailService.sendTaskAssignmentNotification(
        intern.email,
        intern.name,
        task.title,
        task.description,
        task.dueDate,
        task.priority,
        mentorName,
        req.user!.email || 'mentor@indianoil.in'
      );
      logger.info(`Task assignment email notification sent to intern ${intern.email}`);
    } catch (emailError) {
      logger.error('Failed to send task assignment email notification:', emailError);
      // Don't fail the request if email fails
    }

    // No need to populate since we're storing IDs as strings
    logger.info(`Task created: ${task.title} for intern ${intern.name}`);

    res.status(201).json({
      success: true,
      data: task,
      message: 'Task created successfully',
    });
  })
);

/**
 * GET /api/tasks
 * Get tasks with filtering
 */
router.get('/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { internId, mentorId, status, page, limit } = req.query as any;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    
    if (internId) {
      where.internId = internId;
    }
    
    if (status) {
      where.status = status;
    }

    // For mentors, only show their tasks
    if (req.user?.role === 'MENTOR') {
      logger.info(`Mentor role detected, looking up mentor with empId: ${req.user.empId}`);
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (mentor) {
        where.mentorId = mentor._id.toString();
        logger.info(`Mentor found, filtering tasks by mentorId: ${mentor._id.toString()}`);
      } else {
        logger.warn(`No mentor record found for empId: ${req.user.empId}`);
      }
    }

    if (mentorId && req.user?.role === 'ADMIN') {
      where.mentorId = mentorId;
    }

    // For interns, only show their tasks
    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (intern) {
        where.internId = intern._id;
      }
    }

    // Get tasks with pagination
    const [tasks, total] = await Promise.all([
      Task.find(where)
        .skip(skip)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Task.countDocuments(where),
    ]);

    logger.info(`Query filter: ${JSON.stringify(where)}`);
    logger.info(`Found ${tasks.length} tasks out of ${total} total`);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  })
);

/**
 * GET /api/tasks/:id
 * Get task by ID
 */
router.get('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const task = await Task.findById(id);

    if (!task) {
      throw new ApiError('Task not found', 404);
    }

    // Check access permissions
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor || task.mentorId.toString() !== mentor._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (!intern || task.internId.toString() !== intern._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    res.json({
      success: true,
      data: task,
    });
  })
);

/**
 * PUT /api/tasks/:id
 * Update task status or details
 */
router.put('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    let updateData = req.body;

    // Get current task
    const currentTask = await Task.findById(id);

    if (!currentTask) {
      throw new ApiError('Task not found', 404);
    }

    // Check permissions
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor || currentTask.mentorId.toString() !== mentor._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (!intern || currentTask.internId.toString() !== intern._id.toString()) {
        throw new ApiError('Access denied', 403);
      }

      // Interns can only update status
      const allowedFields = ['status'];
      const filteredData = Object.keys(updateData)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
          obj[key] = updateData[key];
          return obj;
        }, {} as any);

      updateData = filteredData;
    }

    // Update task
    const task = await Task.findByIdAndUpdate(id, updateData, { new: true });

    if (!task) {
      throw new ApiError('Task not found', 404);
    }

    // Send email notification to mentor if task is completed
    if (updateData.status === 'Completed' && currentTask.status !== 'Completed') {
      try {
        // Get mentor details for email
        let mentorEmail = '';
        if (req.user?.role === 'MENTOR') {
          const mentor = await Mentor.findOne({ empId: req.user.empId });
          mentorEmail = mentor?.email || req.user.email || 'mentor@indianoil.in';
        } else {
          // For admin updates, get mentor email from the task
          const mentor = await Mentor.findById(task.mentorId);
          mentorEmail = mentor?.email || 'mentor@indianoil.in';
        }

        await EmailService.sendTaskCompletionNotification(
          mentorEmail,
          task.mentorName,
          task.internName,
          task.internId,
          task.title,
          task.description,
          new Date()
        );
        logger.info(`Task completion email notification sent to mentor ${mentorEmail}`);
      } catch (emailError) {
        logger.error('Failed to send task completion email notification:', emailError);
        // Don't fail the request if email fails
      }
    }

    logger.info(`Task updated: ${task.title} - Status: ${task.status}`);

    res.json({
      success: true,
      data: task,
      message: 'Task updated successfully',
    });
  })
);

/**
 * DELETE /api/tasks/:id
 * Delete task (mentors and admins only)
 */
router.delete('/:id',
  authenticate,
  authorize('ADMIN', 'MENTOR'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Get current task
    const currentTask = await Task.findById(id);

    if (!currentTask) {
      throw new ApiError('Task not found', 404);
    }

    // Check permissions for mentors
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor || currentTask.mentorId.toString() !== mentor._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    await Task.findByIdAndDelete(id);

    logger.info(`Task deleted: ${currentTask.title}`);

    res.json({
      success: true,
      message: 'Task deleted successfully',
    });
  })
);

export default router;