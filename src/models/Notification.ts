import mongoose, { Document, Schema } from "mongoose";

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;  // Reference to the jobseeker User
  type: "match" | "update" | "view" | "reminder" | "received";
  title: string;
  description: string;
  isUnread: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["match", "update", "view", "reminder", "received"],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    isUnread: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<INotification>("Notification", notificationSchema);
