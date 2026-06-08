"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const jobRoutes_1 = __importDefault(require("./routes/jobRoutes"));
const courseRoutes_1 = __importDefault(require("./routes/courseRoutes"));
const skillRoutes_1 = __importDefault(require("./routes/skillRoutes"));
const agencyRoutes_1 = __importDefault(require("./routes/agencyRoutes"));
const jobseekerRoutes_1 = __importDefault(require("./routes/jobseekerRoutes"));
const studentRoutes_1 = __importDefault(require("./routes/studentRoutes"));
const certificateRoutes_1 = __importDefault(require("./routes/certificateRoutes"));
const internshipRoutes_1 = __importDefault(require("./routes/internshipRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const publicRoutes_1 = __importDefault(require("./routes/publicRoutes"));
const webManagementRoutes_1 = __importDefault(require("./routes/webManagementRoutes"));
const auth_1 = require("./middleware/auth");
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: process.env.CLIENT_URL || "http://localhost:3001" || "http://localhost:3001", credentials: true }));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// Routes
app.use("/api/auth", authRoutes_1.default);
app.use("/api/admin", adminRoutes_1.default);
app.use("/api/admin/jobs", jobRoutes_1.default);
app.use("/api/admin/courses", courseRoutes_1.default);
app.use("/api/admin/skills", skillRoutes_1.default);
app.use("/api/admin/certificates", certificateRoutes_1.default);
app.use("/api/admin/web-management", auth_1.protect, (0, auth_1.requireRole)("admin"), webManagementRoutes_1.default);
app.use("/api/agency", agencyRoutes_1.default);
app.use("/api/jobseeker", jobseekerRoutes_1.default);
app.use("/api/student", studentRoutes_1.default);
app.use("/api/internships", internshipRoutes_1.default);
app.use("/api/categories", categoryRoutes_1.default);
app.use("/api/public", publicRoutes_1.default);
// Health check
app.get("/api/health", (_req, res) => {
    res.json({ success: true, message: "SDTech API is running" });
});
// 404 fallback
app.use((_req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
});
exports.default = app;
//# sourceMappingURL=app.js.map