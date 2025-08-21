import mongoose from 'mongoose';
import { Project } from '../models/Project';
import { MentorRequest } from '../models/MentorRequest';
import { logger } from '../config/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const sampleProjects = [
  {
    internId: 'IOCL-123456',
    internName: 'Adarsh Kumar',
    mentorId: 'MENTOR002',
    mentorName: 'Ms. Priya Sharma',
    department: 'Information Technology',
    projectTitle: 'Web Application Development for IOCL Portal',
    description: 'Development of a modern web application using React and Node.js for the IOCL internship management portal. The project includes user authentication, role-based access control, and real-time data management.',
    fileUrl: '/reports/web-app-development.pdf',
    status: 'Submitted'
  },
  {
    internId: 'IOCL-123457',
    internName: 'Priya Patel',
    mentorId: 'MENTOR001',
    mentorName: 'Mr. Rajesh Kumar',
    department: 'Information Technology',
    projectTitle: 'Database Optimization for Refinery Operations',
    description: 'Analysis and optimization of database queries for refinery operations management system. Focus on improving query performance and reducing response times.',
    fileUrl: '/reports/database-optimization.pdf',
    status: 'Under Review'
  }
];

async function createSampleProjects() {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    logger.info('MongoDB connected for sample project creation...');

    // Check if projects already exist
    const existingProjects = await Project.find({});
    if (existingProjects.length > 0) {
      logger.info('Sample projects already exist. Skipping creation.');
      return;
    }

    // Create sample projects
    for (const projectData of sampleProjects) {
      const newProject = new Project(projectData);
      await newProject.save();
      logger.info(`Sample project "${projectData.projectTitle}" created successfully.`);
    }

    logger.info('All sample projects created successfully!');
  } catch (error) {
    logger.error('Error creating sample projects:', error);
  } finally {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected.');
  }
}

createSampleProjects();
