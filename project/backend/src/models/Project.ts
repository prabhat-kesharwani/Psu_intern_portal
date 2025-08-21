import mongoose, { Document, Schema } from 'mongoose';

export interface IProject extends Document {
  internId: string;
  internName: string;
  mentorId: string;
  mentorName: string;
  department: string;
  projectTitle: string;
  description?: string;
  submissionDate: Date;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  fileUrl?: string;
  feedback?: string;
  grade?: string;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>({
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
  department: {
    type: String,
    required: true
  },
  projectTitle: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: false
  },
  submissionDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['Submitted', 'Under Review', 'Approved', 'Rejected'],
    default: 'Submitted'
  },
  fileUrl: {
    type: String
  },
  feedback: {
    type: String
  },
  grade: {
    type: String
  },
  rejectionReason: {
    type: String
  }
}, {
  timestamps: true
});

// Create indexes for better query performance
ProjectSchema.index({ mentorId: 1, status: 1 });
ProjectSchema.index({ internId: 1 });

export const Project = mongoose.model<IProject>('Project', ProjectSchema);