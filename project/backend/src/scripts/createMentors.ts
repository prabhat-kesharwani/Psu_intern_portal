import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from '../models/User';
import { Mentor } from '../models/Mentor';
import { logger } from '../config/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const mentors = [
  {
    username: 'MENTOR001',
    password: 'mentor123',
    role: 'MENTOR',
    empId: 'MENTOR001',
    name: 'Mr. Rajesh Kumar',
    email: 'rajesh.kumar@indianoil.in',
    phone: '+91-9876543211',
    department: 'Information Technology',
    isFirstLogin: true
  },
  {
    username: 'MENTOR002',
    password: 'mentor123',
    role: 'MENTOR',
    empId: 'MENTOR002',
    name: 'Ms. Priya Sharma',
    email: 'priya.sharma@indianoil.in',
    phone: '+91-9876543212',
    department: 'Information Technology',
    isFirstLogin: true
  },
  {
    username: 'MENTOR003',
    password: 'mentor123',
    role: 'MENTOR',
    empId: 'MENTOR003',
    name: 'Mr. Amit Patel',
    email: 'amit.patel@indianoil.in',
    phone: '+91-9876543213',
    department: 'Information Technology',
    isFirstLogin: true
  },
  {
    username: 'MENTOR004',
    password: 'mentor123',
    role: 'MENTOR',
    empId: 'MENTOR004',
    name: 'Ms. Neha Singh',
    email: 'neha.singh@indianoil.in',
    phone: '+91-9876543214',
    department: 'Information Technology',
    isFirstLogin: true
  },
  {
    username: 'MENTOR005',
    password: 'mentor123',
    role: 'MENTOR',
    empId: 'MENTOR005',
    name: 'Mr. Milan Goyal',
    email: 'milan.goyal@indianoil.in',
    phone: '+91-9876543215',
    department: 'Marketing',
    isFirstLogin: true
  }
];

async function createMentors() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/iocl');
    logger.info('Connected to database');

    // Check if mentors already exist
    const existingMentors = await User.find({ role: 'MENTOR' });
    if (existingMentors.length > 0) {
      logger.info(`Found ${existingMentors.length} existing mentors. Skipping creation.`);
      existingMentors.forEach(mentor => {
        logger.info(`- ${mentor.name} (${mentor.empId}) - ${mentor.department}`);
      });
      return;
    }

    // Create mentors with hashed passwords
    for (const mentorInfo of mentors) {
      const hashedPassword = await bcrypt.hash(mentorInfo.password, 12);
      
      // Create User entry
      const user = new User({
        username: mentorInfo.username,
        password: hashedPassword,
        role: mentorInfo.role,
        empId: mentorInfo.empId,
        name: mentorInfo.name,
        email: mentorInfo.email,
        phone: mentorInfo.phone,
        department: mentorInfo.department,
        isFirstLogin: mentorInfo.isFirstLogin
      });

      await user.save();
      logger.info(`✅ User created: ${mentorInfo.name} - ${mentorInfo.department}`);

      // Create Mentor entry
      const mentor = new Mentor({
        empId: mentorInfo.empId,
        name: mentorInfo.name,
        department: mentorInfo.department,
        email: mentorInfo.email,
        phone: mentorInfo.phone,
        availability: 'AVAILABLE',
        maxCapacity: 3,
        currentInterns: 0
      });

      await mentor.save();
      logger.info(`✅ Mentor profile created: ${mentorInfo.name} - ${mentorInfo.department}`);
    }

    logger.info('Mentor creation completed successfully');
  } catch (error) {
    logger.error('Error creating mentors:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

createMentors();
