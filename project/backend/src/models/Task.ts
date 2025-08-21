import mongoose, { Document, Schema } from 'mongoose';

export interface ITask extends Document {
  internId: string;
  internName: string;
  mentorId: string;
  mentorName: string;
  title: string;
  description: string;
  dueDate: Date;
  status: 'Pending' | 'In Progress' | 'Completed';
  priority: 'Low' | 'Medium' | 'High';
  assignedBy: string;
  assignedDate: Date;
  completedDate?: Date;
  feedback?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>({
  internId: {
    type: String,
    required: true,
    index: true
  },
  internName: {
    type: String,
    required: true
  },
  mentorId: {
    type: String,
    required: true
  },
  mentorName: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Completed'],
    default: 'Pending'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  assignedBy: {
    type: String,
    required: true
  },
  assignedDate: {
    type: Date,
    default: Date.now
  },
  completedDate: {
    type: Date
  },
  feedback: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Add cascade delete middleware
TaskSchema.pre('save', async function(next) {
  try {
    // Check if intern exists
    const intern = await mongoose.model('Intern').findOne({ internId: this.internId });
    if (!intern) {
      throw new Error('Referenced intern does not exist');
    }
    
    // Check if mentor exists - handle both empId and MongoDB _id
    let mentor = null;
    
    // First try to find by _id (if mentorId is a MongoDB ObjectId string)
    if (this.mentorId && this.mentorId.length === 24) {
      mentor = await mongoose.model('Mentor').findById(this.mentorId);
    }
    
    // If not found by _id, try to find by empId (if mentorId is an empId like "MENTOR001")
    if (!mentor && this.mentorId) {
      mentor = await mongoose.model('Mentor').findOne({ empId: this.mentorId });
    }
    
    if (!mentor) {
      throw new Error('Referenced mentor does not exist');
    }
    
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Create indexes for better query performance
TaskSchema.index({ internId: 1, status: 1 });
TaskSchema.index({ mentorId: 1 });
TaskSchema.index({ dueDate: 1 });

export const Task = mongoose.model<ITask>('Task', TaskSchema);