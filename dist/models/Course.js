"use strict";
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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const courseSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true },
    description: { type: String, default: "" },
    provider: { type: String, required: true, trim: true },
    instructor: { type: String, required: true, trim: true },
    type: { type: String, enum: ["Course", "Workshop"], required: true },
    level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
    duration: { type: String, required: true },
    maxStudents: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["Active", "Closed", "Draft"], default: "Active" },
    thumbnail: { type: String, default: "" },
    enrolled: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    certificate: { type: Boolean, default: false },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    discountValidTill: { type: Date },
    startDate: { type: Date },
    endDate: { type: Date },
    mode: { type: String, enum: ["Online", "Offline"], default: "Online" },
    link: { type: String, default: "" },
    whatYoullLearn: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
}, { timestamps: true });
exports.default = mongoose_1.default.model("Course", courseSchema);
//# sourceMappingURL=Course.js.map