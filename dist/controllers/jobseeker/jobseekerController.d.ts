/**
 * @deprecated
 * This file now only re-exports from the dedicated sub-controllers.
 * Import directly from the sub-controllers for new code:
 *   - registrationController.ts  (registration flow + OTP)
 *   - profileController.ts       (profile view / update / change-password)
 *   - jobController.ts           (job browsing + match scoring)
 *   - helpers.ts                 (shared utilities)
 */
export * from "./registrationController";
export * from "./profileController";
export * from "./jobController";
export { sortExperience } from "./helpers";
//# sourceMappingURL=jobseekerController.d.ts.map