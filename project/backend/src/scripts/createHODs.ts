import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { HOD } from '../models/HOD';
import { User } from '../models/User';
import { logger } from '../config/logger';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// HOD data with realistic departments and correct email addresses
const hodData = [
  {
    name: 'Ms. Soumya Divakaran',
    email: 'mshrishti424@gmail.com',
    empId: 'IOCLHOD001',
    department: 'Information Technology',
    phone: '+91-9876543210'
  },
  {
    name: 'Mr. Kripa Kant',
    email: 'Kantk@indianoil.in',
    empId: 'IOCLHOD002',
    department: 'Marketing',
    phone: '+91-9876543211'
  },
  {
    name: 'Dr. Rajesh Kumar',
    email: 'rajesh.kumar@iocl.in',
    empId: 'IOCLHOD003',
    department: 'Research & Development',
    phone: '+91-9876543212'
  },
  {
    name: 'Ms. Priya Sharma',
    email: 'priya.sharma@iocl.in',
    empId: 'IOCLHOD004',
    department: 'Human Resources',
    phone: '+91-9876543213'
  },
  {
    name: 'Mr. Amit Patel',
    email: 'amit.patel@iocl.in',
    empId: 'IOCLHOD005',
    department: 'Finance',
    phone: '+91-9876543214'
  },
  {
    name: 'Dr. Meera Singh',
    email: 'meera.singh@iocl.in',
    empId: 'IOCLHOD006',
    department: 'Operations',
    phone: '+91-9876543215'
  }
];

const createHODs = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/iocl');
    logger.info('Connected to MongoDB');

    // Create HODs
    for (const hodInfo of hodData) {
      // Check if HOD already exists
      const existingHOD = await HOD.findOne({ 
        $or: [{ email: hodInfo.email }, { empId: hodInfo.empId }] 
      });

      if (existingHOD) {
        logger.info(`HOD ${hodInfo.name} already exists, skipping...`);
        continue;
      }

      // Create HOD
      const hod = new HOD({
        name: hodInfo.name,
        email: hodInfo.email,
        empId: hodInfo.empId,
        department: hodInfo.department,
        phone: hodInfo.phone,
        isActive: true
      });

      await hod.save();
      logger.info(`✅ HOD created: ${hodInfo.name} - ${hodInfo.department}`);

      // Create corresponding User account for HOD
      const hashedPassword = await bcrypt.hash('HOD@123', 12);
      
      const user = new User({
        username: hodInfo.empId,
        password: hashedPassword,
        role: 'HOD',
        empId: hodInfo.empId,
        name: hodInfo.name,
        email: hodInfo.email,
        phone: hodInfo.phone,
        department: hodInfo.department,
        isFirstLogin: true
      });

      await user.save();
      logger.info(`✅ User account created for HOD: ${hodInfo.name}`);
    }

    logger.info('🎉 All HODs created successfully!');
    logger.info('📧 Default password for all HODs: HOD@123');
    logger.info('🔐 HODs should change password on first login');

  } catch (error) {
    logger.error('❌ Error creating HODs:', error);
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
};

// Run the script
if (require.main === module) {
  createHODs();
}

export default createHODs;
