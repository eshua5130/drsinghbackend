import mongoose, { Document, Schema } from "mongoose";

export interface IAgencyProfile extends Document {
  user: mongoose.Types.ObjectId;
  companyName: string;
  industry?: string;
  size?: string;
  foundedYear?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  description?: string;
  missionStatement?: string;
  visionStatement?: string;
  logo?: string;
  gstNumber?: string;
  panNumber?: string;
  isPhoneVerified?: boolean;
  phoneOtp?: string;
  phoneOtpExpiry?: Date;
  isVerified: boolean;
  medicalOwnership?: string;
  medicalFacilityType?: string;
  medicalAcademicStatus?: string;
}

const AgencyProfileSchema = new Schema<IAgencyProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    companyName: { type: String, required: true },
    industry: { type: String },
    size: { type: String },
    foundedYear: { type: String },
    website: { type: String },
    email: { type: String },
    phone: { type: String },
    isPhoneVerified: { type: Boolean, default: false },
    phoneOtp: { type: String },
    phoneOtpExpiry: { type: Date },
    address: { type: String },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    description: { type: String },
    missionStatement: { type: String },
    visionStatement: { type: String },
    logo: { type: String },
    gstNumber: { type: String },
    panNumber: { type: String },
    isVerified: { type: Boolean, default: false },
    medicalOwnership: { type: String },
    medicalFacilityType: { type: String },
    medicalAcademicStatus: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IAgencyProfile>("AgencyProfile", AgencyProfileSchema);
