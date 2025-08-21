import mongoose, { Document, Schema } from 'mongoose';

export interface IMentorRequest extends Document {
  internId: string;
  internMongoId?: mongoose.Types.ObjectId;  // Make optional for existing records
  internName: string;
  internEmail: string;
  internPhone: string;
  course: string;
  institute: string;
  college: string;  // Added college field
  department: string;
  startDate: Date;
  endDate: Date;
  ldTeamMemberId: string;
  ldTeamMemberName: string;
  requestDate: Date;
  status: 'pending' | 'approved' | 'rejected';
  assignedMentorId?: string;
  assignedMentorName?: string;
  assignedMentorEmail?: string;
  hodId: string;
  hodName: string;
  hodEmail: string;
  requestNotes?: string;
  rejectionReason?: string;
  mentorAssignmentDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MentorRequestSchema = new Schema<IMentorRequest>({
  internId: {
    type: String,
    required: true,
    index: true
  },
  internMongoId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,  // Make optional for existing records
    index: true
  },
  internName: {
    type: String,
    required: true
  },
  internEmail: {
    type: String,
    required: true
  },
  internPhone: {
    type: String,
    required: true
  },
  course: {
    type: String,
    required: true
  },
  institute: {
    type: String,
    required: true
  },
  college: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true,
    index: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  ldTeamMemberId: {
    type: String,
    required: true
  },
  ldTeamMemberName: {
    type: String,
    required: true
  },
  requestDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true
  },
  assignedMentorId: {
    type: String
  },
  assignedMentorName: {
    type: String
  },
  assignedMentorEmail: {
    type: String
  },
  hodId: {
    type: String,
    required: true
  },
  hodName: {
    type: String,
    required: true
  },
  hodEmail: {
    type: String,
    required: true
  },
  requestNotes: {
    type: String
  },
  rejectionReason: {
    type: String
  },
  mentorAssignmentDate: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better query performance
MentorRequestSchema.index({ department: 1, status: 1 });
MentorRequestSchema.index({ hodId: 1, status: 1 });
MentorRequestSchema.index({ ldTeamMemberId: 1 });

export const MentorRequest = mongoose.model<IMentorRequest>('MentorRequest', MentorRequestSchema, 'mentorrequests');
