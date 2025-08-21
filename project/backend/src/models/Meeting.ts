import mongoose, { Document, Schema } from 'mongoose';

export interface IMeeting extends Document {
  internId: string;
  internName: string;
  mentorId: string;
  mentorName: string;
  title: string;
  date: Date;
  time: string;
  type: 'Weekly Review' | 'Project Discussion' | 'Feedback Session';
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  agenda?: string;
  location?: string;
  meetingLink?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MeetingSchema = new Schema<IMeeting>({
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
    required: true,
    index: true
  },
  mentorName: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['Weekly Review', 'Project Discussion', 'Feedback Session'],
    default: 'Weekly Review'
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Completed', 'Cancelled'],
    default: 'Scheduled'
  },
  agenda: {
    type: String
  },
  location: {
    type: String
  },
  meetingLink: {
    type: String
  },
  notes: {
    type: String
  }
}, {
  timestamps: true
});

// Create indexes for better query performance
MeetingSchema.index({ internId: 1, date: 1 });
MeetingSchema.index({ mentorId: 1 });
MeetingSchema.index({ status: 1 });

export const Meeting = mongoose.model<IMeeting>('Meeting', MeetingSchema);