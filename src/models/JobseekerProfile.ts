import mongoose, { Document, Schema } from "mongoose";

interface EduLevel {
  schoolName:    string;
  yearOfPassing: string;
  percentage:    string;
  certificateUrl?: string;
}

interface OptionalEdu {
  name:            string;
  specialization?: string;
  instituteName:   string;
  yearOfCompletion: string;
  certificateUrl?: string;
}

interface WorkExperience {
  company:        string;
  jobTitle:       string;
  employmentType: string;
  startDate:      string;
  endDate:        string;
  isCurrent:      boolean;
  description:    string[];
}

export interface IJobseekerProfile extends Document {
  user: mongoose.Types.ObjectId;

  // personal (step 1)
  firstName?:       string;
  lastName?:        string;
  fatherFirstName?: string;
  fatherLastName?:  string;
  dateOfBirth?:     string;
  aadhaarUrl?:      string;
  address?:         string;
  district?:        string;
  state?:           string;
  pinCode?:         string;
  phone?:           string;
  socialCategory?:  string;
  phoneOtp?:        string;
  phoneOtpExpiry?:  Date;
  isPhoneVerified?: boolean;

  // payment (step 2)
  utrNumber?:         string;
  paymentReceiptUrl?: string;

  // education (step 3)
  educationDetails?: {
    highSchool:       EduLevel;
    intermediate:     EduLevel;
    diploma:          OptionalEdu;
    professionalCourse: OptionalEdu;
    postgraduate:     OptionalEdu;
  };

  // experience (step 4)
  workExperience: WorkExperience[];

  // preferences (step 5)
  jobCategories:      string[];
  preferredLocations: string[];
  expectedSalary?:    string;
  noticePeriod?:      string;

  // skills (step 6)
  skills:     string[];
  languages:  string[];

  // documents (step 7)
  resumeUrl?:    string;
  photoUrl?:     string;
  signatureUrl?: string;
  experienceCertificatesUrl?: string;
  additionalDocumentsUrl?:    string;

  // misc (existing / dashboard profile)
  headline?: string;
  bio?:      string;
  avatar?:   string;
  location?: string;
  appliedJobs: mongoose.Types.ObjectId[];

  // registration progress
  registrationStep:      number;
  registrationCompleted: boolean;
}

const eduLevelSchema = {
  schoolName:    { type: String, default: "" },
  yearOfPassing: { type: String, default: "" },
  percentage:    { type: String, default: "" },
  certificateUrl: { type: String },
};

const optionalEduSchema = {
  name:             { type: String, default: "" },
  specialization:   { type: String, default: "" },
  instituteName:    { type: String, default: "" },
  yearOfCompletion: { type: String, default: "" },
  certificateUrl:   { type: String },
};

const JobseekerProfileSchema = new Schema<IJobseekerProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },

    firstName: { type: String },
    lastName:   { type: String },
    fatherFirstName: { type: String },
    fatherLastName: { type: String },
    dateOfBirth: { type: String },
    aadhaarUrl:  { type: String },
    address:     { type: String },
    district:    { type: String },
    state:       { type: String },
    pinCode:     { type: String },
    phone:       { type: String },
    socialCategory: { type: String },
    phoneOtp:    { type: String },
    phoneOtpExpiry: { type: Date },
    isPhoneVerified: { type: Boolean, default: false },

    utrNumber:         { type: String },
    paymentReceiptUrl: { type: String },

    educationDetails: {
      highSchool:         { type: eduLevelSchema,    default: () => ({}) },
      intermediate:       { type: eduLevelSchema,    default: () => ({}) },
      diploma:            { type: optionalEduSchema, default: () => ({}) },
      professionalCourse: { type: optionalEduSchema, default: () => ({}) },
      postgraduate:       { type: optionalEduSchema, default: () => ({}) },
    },

    workExperience: [
      {
        company:        { type: String },
        jobTitle:       { type: String },
        employmentType: { type: String },
        startDate:      { type: String },
        endDate:        { type: String },
        isCurrent:      { type: Boolean, default: false },
        description:    { type: [String], default: [] },
      },
    ],

    jobCategories:      { type: [String], default: [] },
    preferredLocations: { type: [String], default: [] },
    expectedSalary:     { type: String },
    noticePeriod:       { type: String },

    skills:    { type: [String], default: [] },
    languages: { type: [String], default: [] },

    resumeUrl:    { type: String },
    photoUrl:     { type: String },
    signatureUrl: { type: String },
    experienceCertificatesUrl: { type: String },
    additionalDocumentsUrl:    { type: String },

    headline: { type: String },
    bio:      { type: String },
    avatar:   { type: String },
    location: { type: String },
    appliedJobs: [{ type: Schema.Types.ObjectId, ref: "Job" }],

    registrationStep:      { type: Number, default: 1 },
    registrationCompleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model<IJobseekerProfile>("JobseekerProfile", JobseekerProfileSchema);
