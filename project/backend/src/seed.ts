import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, HOD, Mentor, Intern, Application, Assignment, Task, Project } from './models';
import DatabaseConnection from './config/database';
import { logger } from './config/logger';
import passwordUtils from './utils/passwordUtils';

async function main() {
  console.log('🌱 Starting database seed...');

  // Connect to database
  await DatabaseConnection.connect();

  // Clear existing data (preserving real intern data)
  await Promise.all([
    User.deleteMany({}),
    HOD.deleteMany({}),
    // Intern.deleteMany({}), // REMOVED: Preserve existing real intern data
    Mentor.deleteMany({}),
    Application.deleteMany({}),
    Assignment.deleteMany({}),
    Task.deleteMany({}),
    Project.deleteMany({}),
  ]);

  // Create default users
  const users = [
    // Admin users (L&D Team)
    {
      username: 'IOCLAdmin',
      password: 'Adm1n@IOCL2025',
      role: 'ADMIN' as const,
      empId: 'IOCLAdmin',
      name: 'Dr. Suresh Gupta',
      email: 'harsh17215@gmail.com', // Updated email for L&D notifications
      department: 'Learning & Development',
    },
    {
      username: 'L&DAdmin',
      password: 'Adm1n@IOCL2025',
      role: 'ADMIN' as const,
      empId: 'L&DAdmin',
      name: 'Ms. Kavita Singh',
      email: 'kavita.singh@iocl.in',
      department: 'Learning & Development',
    },
    {
      username: 'AdminLD',
      password: 'Adm1n@IOCL2025',
      role: 'ADMIN' as const,
      empId: 'AdminLD',
      name: 'Mr. Vikram Mehta',
      email: 'vikram.mehta@iocl.in',
      department: 'Learning & Development',
    },

    // HOD users - for receiving mentor request notifications
    {
      username: 'IOCLHOD001',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD001',
      name: 'Ms. Soumya Divakaran',
      email: 'mshrishti424@gmail.com', // Updated email for HOD notifications
      phone: '+91-9876543210',
      department: 'Information Technology',
      isFirstLogin: true,
    },
    {
      username: 'IOCLHOD002',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD002',
      name: 'Mr. Kripa Kant',
      email: 'Kantk@indianoil.in', // Updated email for HOD notifications
      phone: '+91-9876543211',
      department: 'Marketing',
      isFirstLogin: true,
    },
    {
      username: 'IOCLHOD003',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD003',
      name: 'Dr. Rajesh Kumar',
      email: 'rajesh.kumar@iocl.in',
      phone: '+91-9876543212',
      department: 'Research & Development',
      isFirstLogin: true,
    },
    {
      username: 'IOCLHOD004',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD004',
      name: 'Ms. Priya Sharma',
      email: 'priya.sharma@iocl.in',
      phone: '+91-9876543213',
      department: 'Human Resources',
      isFirstLogin: true,
    },
    {
      username: 'IOCLHOD005',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD005',
      name: 'Mr. Amit Patel',
      email: 'amit.patel@iocl.in',
      phone: '+91-9876543214',
      department: 'Finance',
      isFirstLogin: true,
    },
    {
      username: 'IOCLHOD006',
      password: 'HOD@123',
      role: 'HOD' as const,
      empId: 'IOCLHOD006',
      name: 'Dr. Meera Singh',
      email: 'meera.singh@iocl.in',
      phone: '+91-9876543215',
      department: 'Operations',
      isFirstLogin: true,
    },

    // Employee users - Demo employees for testing
    {
      username: 'EMP001',
      password: 'password123',
      role: 'EMPLOYEE' as const,
      empId: 'EMP001',
      name: 'Mr. Amit Kumar',
      email: 'amit.kumar@iocl.in',
      department: 'Information Technology',
      isFirstLogin: true,
    },
    {
      username: 'EMP002',
      password: 'password123',
      role: 'EMPLOYEE' as const,
      empId: 'EMP002',
      name: 'Ms. Priya Sharma',
      email: 'priya.sharma@iocl.in',
      department: 'Marketing',
      isFirstLogin: true,
    },

    // Intern users - REMOVED: No demo interns, only real ones from applications
    // {
    //   username: 'IOCL-123456',
    //   password: 'intern123',
    //   role: 'INTERN' as const,
    //   empId: 'IOCL-123456',
    //   name: 'Rahul Sharma',
    //   email: 'rahul.sharma@college.edu',
    //   department: 'Engineering',
    // },
    // {
    //   username: 'IOCL-123457',
    //   password: 'intern123',
    //   role: 'INTERN' as const,
    //   empId: 'IOCL-123457',
    //   name: 'Priya Patel',
    //   email: 'priya.patel@college.edu',
    //   department: 'Information Technology',
    // },
    // {
    //   username: 'IOCL-123458',
    //   password: 'intern123',
    //   role: 'INTERN' as const,
    //   empId: 'IOCL-123458',
    //   name: 'Amit Singh',
    //   email: 'amit.singh@college.edu',
    //   department: 'Human Resources',
    // },
    // Add Information Technology mentors with proper credentials
    {
      username: 'MENTOR001',
      password: 'mentor123',
      role: 'MENTOR' as const,
      empId: 'MENTOR001',
      name: 'Mr. Rajesh Kumar',
      email: 'ratanpal191975@gmail.com',
      phone: '+91-9876543211',
      department: 'Information Technology',
      isFirstLogin: true
    },
    {
      username: 'MENTOR002',
      password: 'mentor123',
      role: 'MENTOR' as const,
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
      role: 'MENTOR' as const,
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
      role: 'MENTOR' as const,
      empId: 'MENTOR004',
      name: 'Ms. Neha Singh',
      email: 'neha.singh@indianoil.in',
      phone: '+91-9876543214',
      department: 'Information Technology',
      isFirstLogin: true
    }
  ];

  // Create users
  for (const userData of users) {
    const user = new User(userData);
    await user.save();
  }

  console.log('✅ Users created');

  // Create HOD records
  const hodUsers = users.filter(user => user.role === 'HOD');
  for (const hodUser of hodUsers) {
    const hod = new HOD({
      name: hodUser.name,
      email: hodUser.email,
      empId: hodUser.empId,
      department: hodUser.department,
      phone: hodUser.phone,
      isActive: true
    });
    await hod.save();
  }

  console.log('✅ HOD records created');

  // Create mentors
  const mentors = [
    {
      empId: 'MENTOR001',
      name: 'Mr. Rajesh Kumar',
      department: 'Information Technology',
      email: 'ratanpal191975@gmail.com',
      phone: '+91-9876543211',
      experience: '10 years',
    },
    {
      empId: 'MENTOR002',
      name: 'Ms. Priya Sharma',
      department: 'Information Technology',
      email: 'priya.sharma@indianoil.in',
      phone: '+91-9876543212',
      experience: '8 years',
    },
    {
      empId: 'MENTOR003',
      name: 'Mr. Amit Patel',
      department: 'Information Technology',
      email: 'amit.patel@indianoil.in',
      phone: '+91-9876543213',
      experience: '12 years',
    },
    {
      empId: 'MENTOR004',
      name: 'Ms. Neha Singh',
      department: 'Information Technology',
      email: 'neha.singh@indianoil.in',
      phone: '+91-9876543214',
      experience: '6 years',
    },
    {
      empId: 'IOCL-123459',
      name: 'Amit Singh',
      department: 'Human Resources',
      email: 'amit.singh@college.edu',
      phone: '9876543210',
      experience: '5 years',
    }
  ];

  for (const mentorData of mentors) {
    const mentor = new Mentor(mentorData);
    await mentor.save();
  }

  console.log('✅ Mentors created');

  // Create sample interns - REMOVED: No demo interns, only real ones from applications
  // const interns = [ ... ]; // REMOVED

  // const createdInterns = [];
  // for (const internData of interns) {
  //   // Hash the password before saving
  //   const hashedPassword = await passwordUtils.hashPassword(internData.password);
  //   const intern = new Intern({
  //     ...internData,
  //     password: hashedPassword
  //   });
  //   await intern.save();
  //   createdInterns.push(intern);
  // }

  // console.log('✅ Interns created');

  // Create applications for interns - REMOVED: No demo applications
  // for (const intern of createdInterns) {
  //   const application = new Application({
  //     internId: intern._id,
  //     status: 'APPROVED',
  //   });
  //   await application.save();
  // }

  // console.log('✅ Applications created');

  // Create mentor assignments - REMOVED: No demo assignments
  // const assignments = [ ... ]; // REMOVED

  // for (const assignment of assignments) {
  //   const intern = await Intern.findOne({ internId: assignment.internId });
  //   const mentor = await Mentor.findOne({ empId: assignment.mentorEmpId });

  //   if (intern && mentor) {
  //     const newAssignment = new Assignment({
  //       internId: intern._id,
  //       mentorId: mentor._id,
  //       department: assignment.department,
  //     });
  //       await newAssignment.save();

  //       // Update mentor's current intern count
  //       await Mentor.findByIdAndUpdate(mentor._id, {
  //         $inc: { currentInterns: 1 },
  //       });
  //     }
  //   }

  // console.log('✅ Assignments created');

  // Create sample tasks - REMOVED: No demo tasks
  // const tasks = [ ... ]; // REMOVED

  // for (const taskData of tasks) {
  //   const intern = await Intern.findOne({ internId: taskData.internId });
  //   const mentor = await Mentor.findOne({ empId: taskData.mentorEmpId });

  //   if (intern && mentor) {
  //     const task = new Task({
  //       internId: intern._id,
  //       mentorId: mentor._id,
  //       title: taskData.title,
  //       description: taskData.description,
  //       dueDate: taskData.dueDate,
  //       priority: taskData.priority,
  //     });
  //       await task.save();
  //     }
  //   }

  // console.log('✅ Tasks created');

  // Create sample projects - REMOVED: No demo projects
  // const projects = [ ... ]; // REMOVED

  // for (const projectData of projects) {
  //   const intern = await Intern.findOne({ internId: taskData.internId });
  //   const mentor = await Mentor.findOne({ empId: taskData.mentorEmpId });

  //   if (intern && mentor) {
  //     const project = new Project({
  //       internId: intern._id,
  //       mentorId: mentor._id,
  //       title: projectData.title,
  //       description: projectData.description,
  //       status: projectData.status,
  //     });
  //       await project.save();
  //     }
  //   }

  // console.log('✅ Projects created');

  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await DatabaseConnection.disconnect();
  });