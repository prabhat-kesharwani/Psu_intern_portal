import mongoose, { Schema, Document } from 'mongoose';

export interface IAssignment extends Document {
  _id: string;
  internId: mongoose.Types.ObjectId;
  mentorId: mongoose.Types.ObjectId;
  department: string;
  assignedAt: Date;
  isActive: boolean;
  intern?: any; // Virtual field for intern
  mentor?: any; // Virtual field for mentor
}

const AssignmentSchema = new Schema<IAssignment>({
  internId: {
    type: Schema.Types.ObjectId,
    ref: 'Intern',
    required: true,
  },
  mentorId: {
    type: Schema.Types.ObjectId,
    ref: 'Mentor',
    required: true,
  },
  department: {
    type: String,
    required: true,
    trim: true,
  },
  assignedAt: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
});

// Add cascade delete middleware
AssignmentSchema.pre('save', async function(next) {
  try {
    // Check if intern exists
    const intern = await mongoose.model('Intern').findById(this.internId);
    if (!intern) {
      throw new Error('Referenced intern does not exist');
    }
    
    // Check if mentor exists - handle both ObjectId and string formats
    let mentor = null;
    
    // First try to find by _id (if mentorId is a MongoDB ObjectId)
    if (this.mentorId) {
      mentor = await mongoose.model('Mentor').findById(this.mentorId);
    }
    
    // If not found by _id, try to find by empId (if mentorId is an empId string)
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

// Virtuals for easy populate aliases
AssignmentSchema.virtual('intern', {
  ref: 'Intern',
  localField: 'internId',
  foreignField: '_id',
  justOne: true,
});

AssignmentSchema.virtual('mentor', {
  ref: 'Mentor',
  localField: 'mentorId',
  foreignField: '_id',
  justOne: true,
});

// Ensure virtuals are included in toObject and toJSON
AssignmentSchema.set('toObject', { virtuals: true });
AssignmentSchema.set('toJSON', { virtuals: true });

// Compound index to ensure unique active assignments
AssignmentSchema.index({ internId: 1, mentorId: 1 }, { unique: true });
AssignmentSchema.index({ internId: 1, isActive: 1 });
AssignmentSchema.index({ mentorId: 1, isActive: 1 });

export const Assignment = mongoose.model<IAssignment>('Assignment', AssignmentSchema, 'assignments');