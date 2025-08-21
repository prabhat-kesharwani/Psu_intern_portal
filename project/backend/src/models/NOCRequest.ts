import mongoose, { Document, Schema } from 'mongoose';

export interface INOCRequest extends Document {
  internId: string;
  internName: string;
  mentorId: string;
  mentorName: string;
  department: string;
  projectTitle: string;
  projectStatus: 'Approved' | 'Under Review';
  requestDate: Date;
  status: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  approvedDate?: Date;
  rejectionReason?: string;
  certificateSent?: boolean;
  certificateSentDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NOCRequestSchema = new Schema<INOCRequest>({
  internId: {
    type: String,
    required: true,
    trim: true,
  },
  internName: {
    type: String,
    required: true,
    trim: true,
  },
  mentorId: {
    type: String,
    required: true,
    trim: true,
  },
  mentorName: {
    type: String,
    required: true,
    trim: true,
  },
  department: {
    type: String,
    required: true,
    trim: true,
  },
  projectTitle: {
    type: String,
    required: true,
    trim: true,
  },
  projectStatus: {
    type: String,
    enum: ['Approved', 'Under Review'],
    required: true,
  },
  requestDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending',
  },
  approvedBy: {
    type: String,
    trim: true,
  },
  approvedDate: {
    type: Date,
  },
  rejectionReason: {
    type: String,
    trim: true,
  },
  certificateSent: {
    type: Boolean,
    default: false,
  },
  certificateSentDate: {
    type: Date,
  },
}, {
  timestamps: true,
});

// Index for efficient queries
NOCRequestSchema.index({ mentorId: 1, status: 1 });
NOCRequestSchema.index({ internId: 1 });
NOCRequestSchema.index({ status: 1 });

export const NOCRequest = mongoose.model<INOCRequest>('NOCRequest', NOCRequestSchema);



