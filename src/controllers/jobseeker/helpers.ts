import JobseekerProfile from "../../models/JobseekerProfile";
import { uploadToR2 } from "../../utils/r2Upload";

// ─── helpers ────────────────────────────────────────────────────────────────

export async function getProfile(userId: string) {
  return JobseekerProfile.findOne({ user: userId });
}

export function sortExperience(expList: any[]): any[] {
  if (!Array.isArray(expList)) return [];
  return [...expList].sort((a, b) => {
    const getEndTime = (exp: any) => {
      if (exp.isCurrent) return new Date("9999-12-31").getTime();
      const time = exp.endDate ? new Date(exp.endDate).getTime() : 0;
      return isNaN(time) ? 0 : time;
    };
    const getStartTime = (exp: any) => {
      const time = exp.startDate ? new Date(exp.startDate).getTime() : 0;
      return isNaN(time) ? 0 : time;
    };

    const endA = getEndTime(a);
    const endB = getEndTime(b);

    if (endA !== endB) {
      return endB - endA;
    }

    const startA = getStartTime(a);
    const startB = getStartTime(b);
    return startB - startA;
  });
}

export async function maybeUpload(
  file: Express.Multer.File | undefined,
  folder: string,
): Promise<string | undefined> {
  if (!file) return undefined;
  return uploadToR2(file.buffer, file.originalname, file.mimetype, folder);
}

export function isStep1ProfileValid(profile: any): boolean {
  return !!(
    profile.firstName?.trim() &&
    profile.lastName?.trim() &&
    profile.fatherFirstName?.trim() &&
    profile.fatherLastName?.trim() &&
    profile.dateOfBirth?.trim() &&
    profile.address?.trim() &&
    profile.district?.trim() &&
    profile.state?.trim() &&
    profile.pinCode?.trim() &&
    profile.phone?.trim() &&
    profile.socialCategory?.trim() &&
    profile.isPhoneVerified
  );
}
