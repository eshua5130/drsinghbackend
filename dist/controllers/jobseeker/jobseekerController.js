"use strict";
/**
 * @deprecated
 * This file now only re-exports from the dedicated sub-controllers.
 * Import directly from the sub-controllers for new code:
 *   - registrationController.ts  (registration flow + OTP)
 *   - profileController.ts       (profile view / update / change-password)
 *   - jobController.ts           (job browsing + match scoring)
 *   - helpers.ts                 (shared utilities)
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sortExperience = void 0;
__exportStar(require("./registrationController"), exports);
__exportStar(require("./profileController"), exports);
__exportStar(require("./jobController"), exports);
var helpers_1 = require("./helpers");
Object.defineProperty(exports, "sortExperience", { enumerable: true, get: function () { return helpers_1.sortExperience; } });
//# sourceMappingURL=jobseekerController.js.map