import mongoose, { Schema, Document } from 'mongoose';

export interface IIntern extends Document {
  _id: mongoose.Types.ObjectId;
  internId: string;
  name: string;
  email: string;
  phone: string;
  institute: string;
  course: string;
  semester: string;
  rollNumber: string;
  department: string;
  startDate: Date;
  endDate: Date;
  address: string;
  documents: Record<string, string>;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'COMPLETED';
  referredBy: string;
  referredByEmpId: string;
  password: string; // Added password field for intern login
  createdAt: Date;
  updatedAt: Date;
  assignments?: any[]; // Virtual field for assignments
  applications?: any[]; // Virtual field for applications
  feedback?: any[]; // Virtual field for feedback
  tasks?: any[]; // Virtual field for tasks
  projects?: any[]; // Virtual field for projects
  meetings?: any[]; // Virtual field for meetings
}

const InternSchema = new Schema<IIntern>({
  internId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  institute: {
    type: String,
    required: true,
    trim: true,
  },
  course: {
    type: String,
    required: true,
    trim: true,
  },
  semester: {
    type: String,
    required: true,
    trim: true,
  },
  rollNumber: {
    type: String,
    required: true,
    trim: true,
  },
  department: {
    type: String,
    required: true,
    trim: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  address: {
    type: String,
    required: true,
    trim: true,
  },
  documents: {
    type: Schema.Types.Mixed,
    default: {},
  },
  status: {
    type: String,
    enum: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'COMPLETED'],
    default: 'SUBMITTED',
  },
  referredBy: {
    type: String,
    required: true,
    trim: true,
  },
  referredByEmpId: {
    type: String,
    required: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    trim: true,
  },
}, {
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
});

// Ensure virtuals are included in toObject and toJSON
InternSchema.set('toObject', { virtuals: true });
InternSchema.set('toJSON', { virtuals: true });

// Virtuals for reverse population
// Assignments linked to this intern
InternSchema.virtual('assignments', {
  ref: 'Assignment',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Applications submitted for this intern
InternSchema.virtual('applications', {
  ref: 'Application',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Feedback records for this intern
InternSchema.virtual('feedback', {
  ref: 'Feedback',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Tasks assigned to this intern
InternSchema.virtual('tasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Projects submitted by this intern
InternSchema.virtual('projects', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Meetings for this intern
InternSchema.virtual('meetings', {
  ref: 'Meeting',
  localField: '_id',
  foreignField: 'internId',
  justOne: false,
});

// Pre-remove middleware to clean up related data
InternSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  try {
    const internId = this._id;
    const internIdString = this.internId;
    
    console.log(`Cleaning up data for intern: ${internIdString}`);
    
    // Clean up assignments
    await mongoose.model('Assignment').deleteMany({ internId: internId });
    console.log(`Cleaned up assignments for intern: ${internIdString}`);
    
    // Clean up tasks
    await mongoose.model('Task').deleteMany({ internId: internIdString });
    console.log(`Cleaned up tasks for intern: ${internIdString}`);
    
    // Clean up projects
    await mongoose.model('Project').deleteMany({ internId: internIdString });
    console.log(`Cleaned up projects for intern: ${internIdString}`);
    
    // Clean up applications
    await mongoose.model('Application').deleteMany({ internId: internId });
    console.log(`Cleaned up applications for intern: ${internIdString}`);
    
    // Clean up feedback
    await mongoose.model('Feedback').deleteMany({ internId: internId });
    console.log(`Cleaned up feedback for intern: ${internIdString}`);
    
    // Clean up meetings
    await mongoose.model('Meeting').deleteMany({ internId: internIdString });
    console.log(`Cleaned up meetings for intern: ${internIdString}`);
    
    // Update mentor current intern counts
    const assignments = await mongoose.model('Assignment').find({ internId: internId });
    for (const assignment of assignments) {
      await mongoose.model('Mentor').findByIdAndUpdate(assignment.mentorId, {
        $inc: { currentInterns: -1 }
      });
    }
    
    next();
  } catch (error) {
    console.error('Error during intern cleanup:', error);
    next(error as Error);
  }
});

export const Intern = mongoose.model<IIntern>('Intern', InternSchema, 'interns');