import mongoose from 'mongoose';
import { Intern } from '../models/Intern';
import { logger } from '../config/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function checkInterns() {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    logger.info('MongoDB connected for intern check...');

    // Find all interns
    const interns = await Intern.find({}).select('internId name email status password');
    
    logger.info(`Found ${interns.length} interns in database:`);
    
    for (const intern of interns) {
      logger.info(`- ${intern.internId}: ${intern.name} (${intern.email}) - Status: ${intern.status} - Has password: ${!!intern.password}`);
    }

    // Check for specific intern
    const specificIntern = await Intern.findOne({ internId: 'IOCL-123460' });
    if (specificIntern) {
      logger.info(`\nFound intern IOCL-123460:`);
      logger.info(`- Name: ${specificIntern.name}`);
      logger.info(`- Email: ${specificIntern.email}`);
      logger.info(`- Status: ${specificIntern.status}`);
      logger.info(`- Has password: ${!!specificIntern.password}`);
      logger.info(`- Password length: ${specificIntern.password?.length || 0}`);
    } else {
      logger.info('\nIntern IOCL-123460 not found in Intern collection');
    }

    // Also check User collection for this intern
    const { User } = await import('../models/User');
    const userIntern = await User.findOne({ 
      $or: [
        { username: 'IOCL-123460' },
        { empId: 'IOCL-123460' }
      ]
    });
    
    if (userIntern) {
      logger.info(`\nFound user IOCL-123460 in User collection:`);
      logger.info(`- Role: ${userIntern.role}`);
      logger.info(`- Name: ${userIntern.name}`);
      logger.info(`- Has password: ${!!userIntern.password}`);
    } else {
      logger.info('\nUser IOCL-123460 not found in User collection');
    }

  } catch (error) {
    logger.error('Error checking interns:', error);
  } finally {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected.');
  }
}

checkInterns();
