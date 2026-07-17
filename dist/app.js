"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const helmet_1 = __importDefault(require("helmet"));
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
// Trust proxy to correctly identify client IP behind load balancers/proxies
app.set("trust proxy", 1);
const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001"
].filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin)
            return callback(null, true);
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}));
// Security Middlewares
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
// Rate Limiting has been removed globally
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: process.env.NODE_ENV === "development" ? 5000 : 100,
//   message: "Too many requests from this IP, please try again later.",
//   standardHeaders: true,
//   legacyHeaders: false,
//   store: new RedisStore({
//     sendCommand: (...args: string[]) => redisClient.call(args[0], ...args.slice(1)) as any,
//   }),
// });
// app.use(limiter);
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
app.use("/api/learner", jobseekerRoutes_1.default);
app.use("/api/student", studentRoutes_1.default);
app.use("/api/internships", internshipRoutes_1.default);
app.use("/api/categories", categoryRoutes_1.default);
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
app.use("/api/payments", paymentRoutes_1.default);
app.use("/api/public", publicRoutes_1.default);
// Health check
app.get("/api/health", (_req, res) => {
    res.json({ success: true, message: "SDTech API is running" });
});
// 404 fallback
app.use((_req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
});
// Global Error Handler
app.use((err, _req, res, _next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error",
        // Only send stack trace in development
        ...(process.env.NODE_ENV === "development" && { stack: err.stack })
    });
});
exports.default = app;
//# sourceMappingURL=app.js.map