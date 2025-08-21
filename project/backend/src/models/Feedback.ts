import mongoose, { Schema, Document } from 'mongoose';

export interface IFeedback extends Document {
  _id: string;
  internId: mongoose.Types.ObjectId;
  mentorId: mongoose.Types.ObjectId;
  rating: number;
  communication: number;
  technical: number;
  teamwork: number;
  initiative: number;
  comments: string;
  createdAt: Date;
  intern?: any; // Virtual field for intern
  mentor?: any; // Virtual field for mentor
}

const FeedbackSchema = new Schema<IFeedback>({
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
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
  },
  communication: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
  },
  technical: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
  },
  teamwork: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
  },
  initiative: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
  },
  comments: {
    type: String,
    required: true,
    trim: true,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
});

// Virtual for intern relationship
FeedbackSchema.virtual('intern', {
  ref: 'Intern',
  localField: 'internId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for mentor relationship
FeedbackSchema.virtual('mentor', {
  ref: 'Mentor',
  localField: 'mentorId',
  foreignField: '_id',
  justOne: true,
});



// Indexes for performance
FeedbackSchema.index({ internId: 1 });
FeedbackSchema.index({ mentorId: 1 });

export const Feedback = mongoose.model<IFeedback>('Feedback', FeedbackSchema, 'feedback');