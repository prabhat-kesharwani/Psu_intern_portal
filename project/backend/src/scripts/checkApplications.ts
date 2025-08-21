import mongoose from 'mongoose';
import { Application, Intern } from '../models';
import { logger } from '../config/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function checkApplications() {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    logger.info('MongoDB connected for application check...');

    // Find all applications
    const applications = await Application.find({}).populate('internId', 'internId name email status');
    
    logger.info(`Found ${applications.length} applications in database:`);
    
    for (const app of applications) {
      logger.info(`- Application ID: ${app._id}`);
      const intern = app.internId as any; // Type assertion for populated field
      logger.info(`  - Intern: ${intern?.internId || 'Unknown'} (${intern?.name || 'Unknown'})`);
      logger.info(`  - Status: ${app.status}`);
      logger.info(`  - Created: ${app.createdAt}`);
      logger.info('  ---');
    }

  } catch (error) {
    logger.error('Error checking applications:', error);
  } finally {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected.');
  }
}

checkApplications();
