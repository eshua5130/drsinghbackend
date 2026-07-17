import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes   from "./routes/authRoutes";
import adminRoutes  from "./routes/adminRoutes";
import jobRoutes    from "./routes/jobRoutes";
import courseRoutes from "./routes/courseRoutes";
import skillRoutes  from "./routes/skillRoutes";
import agencyRoutes    from "./routes/agencyRoutes";
import jobseekerRoutes from "./routes/jobseekerRoutes";
import studentRoutes from "./routes/studentRoutes";
import certificateRoutes from "./routes/certificateRoutes";
import internshipRoutes from "./routes/internshipRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import publicRoutes from "./routes/publicRoutes";
import webManagementRoutes from "./routes/webManagementRoutes";
import { protect, requireRole } from "./middleware/auth";


const app: Application = express();

// Trust proxy to correctly identify client IP behind load balancers/proxies
app.set("trust proxy", 1);

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001"
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true
}));

// Security Middlewares
app.use(helmet({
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

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use("/api/auth",   authRoutes);
app.use("/api/admin",  adminRoutes);
app.use("/api/admin/jobs",    jobRoutes);
app.use("/api/admin/courses", courseRoutes);
app.use("/api/admin/skills",  skillRoutes);
app.use("/api/admin/certificates", certificateRoutes);
app.use("/api/admin/web-management", protect, requireRole("admin"), webManagementRoutes);
app.use("/api/agency",    agencyRoutes);
app.use("/api/jobseeker", jobseekerRoutes);
app.use("/api/learner",   jobseekerRoutes);
app.use("/api/student",   studentRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/categories", categoryRoutes);
import paymentRoutes from "./routes/paymentRoutes";

app.use("/api/payments", paymentRoutes);
app.use("/api/public", publicRoutes);



// Health check

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ success: true, message: "SDTech API is running" });
});

// 404 fallback
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    // Only send stack trace in development
    ...(process.env.NODE_ENV === "development" && { stack: err.stack })
  });
});

export default app;
