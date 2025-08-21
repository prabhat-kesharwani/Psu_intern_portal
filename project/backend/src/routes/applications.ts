import { Router } from 'express';
import mongoose from 'mongoose';
import { Application, Intern, User } from '../models';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { CreateApplicationSchema, UpdateApplicationSchema, ApiError } from '../types';
import { logger } from '../config/logger';
import { emitStatusUpdate } from '../services/websocket';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { EmailService } from '../services/emailService';
import passwordUtils from '../utils/passwordUtils';

const router = Router();

// Ensure upload directory exists
const uploadDir = 'uploads/intern-documents';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// --- MULTER CONFIGURATION ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});

const fileUploadFields = upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'resume', maxCount: 1 },
  { name: 'collegeId', maxCount: 1 },
  { name: 'lastSemesterResult', maxCount: 1 },
  { name: 'noc', maxCount: 1 },
  { name: 'idProof', maxCount: 1 },
  { name: 'otherDocument', maxCount: 1 },
]);

/**
 * POST /api/applications
 * Submit a new application (creates intern first, then application)
 */
router.post(
  '/',
  authenticate,
  authorize('ADMIN', 'EMPLOYEE'),
  fileUploadFields,
  asyncHandler(async (req, res) => {
    logger.debug('Received POST /api/applications request');
    logger.debug('Request Body (text fields):', req.body);
    logger.debug('Request Files:', req.files);

    // Validate the request body using Zod schema
    try {
      CreateApplicationSchema.parse(req.body);
    } catch (error: any) {
      logger.warn('Validation failed:', error.errors);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors.reduce((acc: any, err: any) => {
          const field = err.path.join('.');
          acc[field] = err.message;
          return acc;
        }, {}),
      });
    }

    const {
      fullName,
      email,
      phone,
      collegeName,
      course,
      semester,
      rollNumber,
      department,
      startDate,
      endDate,
      address,
      referredBy,
      referredByEmpId,
    } = req.body;

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const documents: Record<string, string> = {};

    // Process uploaded files
    for (const fieldName of Object.keys(files)) {
      if (files[fieldName] && files[fieldName][0]) {
        // Store the URL path instead of the file system path
        const fileName = files[fieldName][0].filename;
        documents[fieldName] = `/uploads/intern-documents/${fileName}`;
      }
    }

    try {
      // Check if Intern with same email or roll number exists
      const existingIntern = await Intern.findOne({
        $or: [{ email }, { rollNumber }],
      });

      if (existingIntern) {
        return res.status(409).json({
          success: false,
          message: 'Intern with this email or roll number already exists',
          errors: {
            email: 'Email already exists',
            rollNumber: 'Roll number already exists',
          },
        });
      }

      // Generate unique intern ID - improved to avoid reusing deleted IDs
      const lastIntern = await Intern.findOne().sort({ internId: -1 });
      let nextNumber = 123456;
      
      if (lastIntern && lastIntern.internId) {
        const lastNumber = parseInt(lastIntern.internId.replace('IOCL-', ''));
        nextNumber = lastNumber + 1;
        
        // Additional check: ensure the generated ID doesn't already exist
        // This handles cases where IDs might have been deleted
        let attempts = 0;
        const maxAttempts = 100;
        
        while (attempts < maxAttempts) {
          const generatedInternId = `IOCL-${String(nextNumber).padStart(6, '0')}`;
          const existingIntern = await Intern.findOne({ internId: generatedInternId });
          
          if (!existingIntern) {
            // ID is available, use it
            break;
          }
          
          // ID exists, try next number
          nextNumber++;
          attempts++;
        }
        
        if (attempts >= maxAttempts) {
          throw new Error('Unable to generate unique intern ID after multiple attempts');
        }
      }
      
      const generatedInternId = `IOCL-${String(nextNumber).padStart(6, '0')}`;

      // Generate a random password for the intern
      const generatedPassword = passwordUtils.generateRandomPassword();
      const hashedPassword = await passwordUtils.hashPassword(generatedPassword);

      // Create new Intern document first
      const newIntern = new Intern({
        internId: generatedInternId,
        name: fullName,
        email,
        phone,
        institute: collegeName,
        course,
        semester,
        rollNumber,
        department,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        address,
        referredBy,
        referredByEmpId,
        documents,
        status: 'SUBMITTED',
        password: hashedPassword, // Store hashed password
      });

      await newIntern.save();

      // === ADDITIONAL LOGGING ===
      console.log('New intern created:', newIntern);
      console.log("Intern's MongoDB _id:", newIntern._id);
      // =========================

      logger.info(`Intern created successfully with ID: ${generatedInternId}`);

      // Send credentials email to the intern
      try {
        const emailSent = await EmailService.sendInternCredentials({
          internEmail: email,
          internName: fullName,
          username: generatedInternId,
          password: generatedPassword
        });
        
        if (emailSent) {
          logger.info(`Credentials email sent successfully to ${email}`);
        } else {
          logger.warn(`Failed to send credentials email to ${email}`);
        }
      } catch (emailError) {
        logger.error(`Error sending credentials email to ${email}:`, emailError);
        // Don't fail the application creation if email fails
      }

      // Now create Application document with the intern's ObjectId
      const application = new Application({
        internId: newIntern._id, // Use the newly created intern's _id
        status: 'SUBMITTED',
        reviewedBy: new mongoose.Types.ObjectId(req.user!._id),
      });

      await application.save();
      logger.info(`Application created successfully for intern: ${generatedInternId}`);

      // Populate the intern field for response
      await application.populate({
        path: 'internId',
        select: 'name internId department startDate endDate',
      });

      // Emit status update for real-time notifications
      emitStatusUpdate({
        type: 'APPLICATION_STATUS',
        id: application._id.toString(),
        status: 'SUBMITTED',
      });

      logger.info(`Application submitted successfully for intern: ${fullName} by ${req.user!.name}`);

      res.status(201).json({
        success: true,
        data: {
          application,
          intern: newIntern,
        },
        message: 'Application submitted successfully',
      });
    } catch (error: any) {
      logger.error('Error creating application:', error);

      // If there was an error, clean up any uploaded files
      if (files) {
        for (const fieldName of Object.keys(files)) {
          if (files[fieldName] && files[fieldName][0]) {
            try {
              fs.unlinkSync(files[fieldName][0].path);
            } catch (cleanupError) {
              logger.warn('Failed to cleanup uploaded file:', cleanupError);
            }
          }
        }
      }

      if (error.code === 11000) {
        // Duplicate key error
        const field = Object.keys(error.keyPattern)[0];
        return res.status(409).json({
          success: false,
          message: 'Duplicate entry',
          errors: { [field]: `${field} already exists` },
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Internal server error while creating application',
        errors: { general: 'Failed to create application' },
      });
    }
  })
);

/**
 * GET /api/applications
 * Get all applications with optional filtering
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status, department } = req.query;

    const query: any = {};
    if (status) query.status = status;

    try {
      let applications = await Application.find(query)
        .sort({ createdAt: -1 })
        .populate({
          path: 'internId',
          select:
            'internId name email phone institute course semester department startDate endDate referredBy referredByEmpId documents status',
        })
        .populate({
          path: 'reviewedBy',
          select: 'name empId',
        });

      // Filter applications based on user role
      const filteredApplications = applications.filter((app) => {
        const populatedIntern = app.internId as any;

        if (!populatedIntern) {
          logger.warn(`Application ${app._id} has unpopulated intern data. Skipping.`);
          return false;
        }

        // If user is an intern, only show their own application
        if (req.user?.role === 'INTERN') {
          // For interns, check both empId and internId since the JWT might have either
          const userIdentifier = req.user.empId || req.user.internId;
          logger.info(`Filtering for intern: userIdentifier=${userIdentifier}, intern.internId=${populatedIntern.internId}, match=${populatedIntern.internId === userIdentifier}`);
          return populatedIntern.internId === userIdentifier;
        }

        // If user is an employee, only show applications they referred
        if (req.user?.role === 'EMPLOYEE' && populatedIntern.referredByEmpId !== req.user.empId) {
          return false;
        }

        // Filter by department if specified
        if (department && populatedIntern.department !== department) {
          return false;
        }

        return true;
      });

      res.json({
        success: true,
        data: filteredApplications,
        total: filteredApplications.length,
      });
    } catch (error) {
      logger.error('Error fetching applications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch applications',
        errors: { general: 'Internal server error' },
      });
    }
  }),
);

/**
 * GET /api/applications/:id
 * Get application by ID
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    try {
      const application = await Application.findById(id)
        .populate({
          path: 'internId',
          select:
            'internId name email phone institute course semester department startDate endDate address referredBy referredByEmpId documents status',
        })
        .populate({
          path: 'reviewedBy',
          select: 'name empId',
        });

      if (!application) {
        return res.status(404).json({
          success: false,
          message: 'Application not found',
          errors: { id: 'Application not found' },
        });
      }

      const populatedIntern = application.internId as any;
      if (!populatedIntern) {
        logger.error(`Failed to populate intern for application ${application._id}`);
        return res.status(500).json({
          success: false,
          message: 'Internal Server Error: Intern data not populated',
          errors: { general: 'Failed to load intern data' },
        });
      }

      // Check access permissions
      if (req.user?.role === 'EMPLOYEE') {
        if (populatedIntern.referredByEmpId !== req.user.empId) {
          return res.status(403).json({
            success: false,
            message: 'Access denied',
            errors: { access: 'You can only view applications you referred' },
          });
        }
      }

      res.json({
        success: true,
        data: application,
      });
    } catch (error) {
      logger.error('Error fetching application:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch application',
        errors: { general: 'Internal server error' },
      });
    }
  }),
);

/**
 * PUT /api/applications/:id
 * Update application status (L&D team only)
 */
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validateBody(UpdateApplicationSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, reviewNotes } = req.body;

    try {
      const application = await Application.findById(id).populate('internId');

      if (!application) {
        return res.status(404).json({
          success: false,
          message: 'Application not found',
          errors: { id: 'Application not found' },
        });
      }

      const populatedIntern = application.internId as any;
      if (!populatedIntern) {
        logger.error(`Failed to populate intern for application ${application._id}`);
        return res.status(500).json({
          success: false,
          message: 'Internal Server Error: Intern data not populated',
          errors: { general: 'Failed to load intern data' },
        });
      }

      // Update application
      application.status = status;
      application.reviewNotes = reviewNotes;
      application.reviewedBy = new mongoose.Types.ObjectId(req.user!._id);
      await application.save();

      // Update intern status accordingly
      if (status === 'APPROVED') {
        await Intern.findByIdAndUpdate(populatedIntern._id, { status: 'APPROVED' });
      } else if (status === 'REJECTED') {
        await Intern.findByIdAndUpdate(populatedIntern._id, { status: 'REJECTED' });
      }

      // Emit status update
      emitStatusUpdate({
        type: 'APPLICATION_STATUS',
        id: application._id.toString(),
        status,
      });

      logger.info(`Application ${status.toLowerCase()}: ${populatedIntern.name} by ${req.user!.name}`);

      res.json({
        success: true,
        data: application,
        message: `Application ${status.toLowerCase()} successfully`,
      });
    } catch (error) {
      logger.error('Error updating application:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update application',
        errors: { general: 'Internal server error' },
      });
    }
  }),
);

/**
 * GET /api/applications/status/pending
 * Get pending applications for review
 */
router.get(
  '/status/pending',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    try {
      const applications = await Application.find({ status: 'SUBMITTED' })
        .sort({ createdAt: 1 })
        .populate({
          path: 'internId',
          select:
            'internId name email phone institute course semester department startDate endDate referredBy referredByEmpId documents',
        });

      res.json({
        success: true,
        data: applications,
        total: applications.length,
      });
    } catch (error) {
      logger.error('Error fetching pending applications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch pending applications',
        errors: { general: 'Internal server error' },
      });
    }
  }),
);

export default router;
