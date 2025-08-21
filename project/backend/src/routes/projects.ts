import { Router } from 'express';
import { Project, Assignment, Mentor, Intern } from '../models';
import { authenticate, authorize, authorizeMentorAccess } from '../middleware/auth';
import { validateBody } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { CreateProjectSchema, ApiError } from '../types';
import { logger } from '../config/logger';
import { z } from 'zod';

const router = Router();

// Query schema for filtering projects
const GetProjectsQuerySchema = z.object({
  internId: z.string().optional(),
  mentorId: z.string().optional(),
  status: z.string().optional(),
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
});

/**
 * POST /api/projects
 * Create a new project submission
 */
router.post('/',
  authenticate,
  authorize('INTERN', 'ADMIN'),
  validateBody(CreateProjectSchema),
  asyncHandler(async (req, res) => {
    const { internId, title, description } = req.body;

    // For interns, use their own ID
    let actualInternId = internId;
    if (req.user!.role === 'INTERN') {
      // For interns, use their empId (which is their internId string)
      actualInternId = req.user!.empId!;
    }

    // Find the intern by internId string (not MongoDB _id)
    const intern = await Intern.findOne({ internId: actualInternId });
    
    if (!intern) {
      throw new ApiError('Intern record not found', 404);
    }

    // Get mentor assignment
    const assignment = await Assignment.findOne({
      internId: intern._id,
      isActive: true,
    }).populate(['mentor', 'intern']);

    if (!assignment) {
      throw new ApiError('No active mentor assignment found', 404);
    }

    // Create project submission
    const project = new Project({
      internId: actualInternId,
      mentorId: assignment.mentorId,
      title,
      description,
    });
    await project.save();

    logger.info(`Project submitted: ${project.projectTitle} by ${project.internName}`);

    res.status(201).json({
      success: true,
      data: project,
      message: 'Project submitted successfully',
    });
  })
);

/**
 * GET /api/projects
 * Get project submissions with filtering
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

    // For mentors, only show their projects
    if (req.user?.role === 'MENTOR') {
      // Search by mentor's empId (string), not MongoDB _id
      where.mentorId = req.user.empId;
    }

    if (mentorId && req.user?.role === 'ADMIN') {
      where.mentorId = mentorId;
    }

    // For interns, only show their projects
    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (intern) {
        where.internId = intern._id;
      }
    }

    // Get projects with pagination
    const [projects, total] = await Promise.all([
      Project.find(where)
        .skip(skip)
        .limit(Number(limit))
        .sort({ submittedAt: -1 })
        .populate({ path: 'intern', select: 'name internId department' })
        .populate({ path: 'mentor', select: 'name empId' }),
      Project.countDocuments(where),
    ]);


    res.json({
      success: true,
      data: {
        projects,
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
 * GET /api/projects/:id
 * Get project by ID
 */
router.get('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const project = await Project.findById(id)
      .populate({ path: 'intern', select: 'name internId department' })
      .populate({ path: 'mentor', select: 'name empId' });

    if (!project) {
      throw new ApiError('Project not found', 404);
    }

    // Check access permissions
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor || project.mentorId.toString() !== mentor._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (!intern || project.internId.toString() !== intern._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    }

    res.json({
      success: true,
      data: project,
    });
  })
);

/**
 * PUT /api/projects/:id
 * Update project status or details
 */
router.put('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, feedback, grade } = req.body;

    // Get current project
    const currentProject = await Project.findById(id)
      .populate('intern')
      .populate('mentor');

    if (!currentProject) {
      throw new ApiError('Project not found', 404);
    }

    // Check permissions - only mentors and admins can update status
    if (req.user?.role === 'MENTOR') {
      const mentor = await Mentor.findOne({ empId: req.user.empId });

      if (!mentor || currentProject.mentorId.toString() !== mentor._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    } else if (req.user?.role !== 'ADMIN') {
      throw new ApiError('Access denied', 403);
    }

    // Update project
    const updateData: any = {};
    if (status) updateData.status = status;
    if (feedback) updateData.feedback = feedback;
    if (grade) updateData.grade = grade;
    if (status === 'APPROVED' || status === 'REJECTED') {
      updateData.reviewedAt = new Date();
    }

    const project = await Project.findByIdAndUpdate(id, updateData, { new: true })
      .populate({ path: 'intern', select: 'name internId department' })
      .populate({ path: 'mentor', select: 'name empId' });

    if (!project) {
      throw new ApiError('Project not found', 404);
    }
    logger.info(`Project ${status}: ${project.projectTitle} by ${project.internName}`);

    res.json({
      success: true,
      data: project,
      message: `Project ${status?.toLowerCase()} successfully`,
    });
  })
);

/**
 * POST /api/projects/:id/upload
 * Upload project file
 */
router.post('/:id/upload',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Get project
    const project = await Project.findById(id).populate('intern');

    if (!project) {
      throw new ApiError('Project not found', 404);
    }

    // Check permissions - only the intern who owns the project can upload
    if (req.user?.role === 'INTERN') {
      const intern = await Intern.findOne({ internId: req.user.empId });

      if (!intern || project.internId.toString() !== intern._id.toString()) {
        throw new ApiError('Access denied', 403);
      }
    } else if (req.user?.role !== 'ADMIN') {
      throw new ApiError('Access denied', 403);
    }

    // For now, simulate file upload
    const fileUrl = `/uploads/projects/${id}/project-report.pdf`;

    // Update project with file URL
    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { fileUrl },
      { new: true }
    );

    logger.info(`Project file uploaded: ${project.projectTitle}`);

    res.json({
      success: true,
      data: { url: fileUrl },
      message: 'Project file uploaded successfully',
    });
  })
);

export default router;