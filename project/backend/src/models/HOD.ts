import mongoose, { Schema, Document } from 'mongoose';

export interface IHOD extends Document {
  _id: string;
  empId: string;
  name: string;
  email: string;
  department: string;
  phone?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HODSchema = new Schema<IHOD>({
  empId: { 
    type: String, 
    required: true, 
    unique: true 
  },
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  department: { 
    type: String, 
    required: true 
  },
  phone: { 
    type: String 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  }
}, { 
  timestamps: true 
});

// Ensure unique department constraint (one HOD per department)
HODSchema.index({ department: 1 }, { unique: true });

export const HOD = mongoose.model<IHOD>('HOD', HODSchema, 'hods');
