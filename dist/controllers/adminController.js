"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rejectRefund = exports.refundPayment = exports.updateAdminProfile = exports.getAdminDashboard = exports.updatePaymentStatus = exports.getPayments = exports.getReportsAnalytics = exports.getAdminStats = void 0;
const User_1 = __importDefault(require("../models/User"));
const Payment_1 = __importDefault(require("../models/Payment"));
const Job_1 = __importDefault(require("../models/Job"));
const JobApplication_1 = __importDefault(require("../models/JobApplication"));
const InternshipApplication_1 = __importDefault(require("../models/InternshipApplication"));
const Enrollment_1 = __importDefault(require("../models/Enrollment"));
const Course_1 = __importDefault(require("../models/Course"));
const Internship_1 = __importDefault(require("../models/Internship"));
const getAdminStats = async (req, res) => {
    try {
        // Get counts for each user type
        const [totalUsers, jobSeekers, companies, students] = await Promise.all([
            User_1.default.countDocuments(),
            User_1.default.countDocuments({ userType: "jobseeker" }),
            User_1.default.countDocuments({ userType: "agency" }),
            User_1.default.countDocuments({ userType: "student" }),
        ]);
        const stats = [
            {
                label: "Total Users",
                value: totalUsers,
                change: 0,
            },
            {
                label: "Job Seekers",
                value: jobSeekers,
                change: 0,
            },
            {
                label: "Companies",
                value: companies,
                change: 0,
            },
            {
                label: "Students",
                value: students,
                change: 0,
            },
        ];
        res.status(200).json({
            success: true,
            stats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Server Error",
        });
    }
};
exports.getAdminStats = getAdminStats;
const getReportsAnalytics = async (req, res) => {
    try {
        const now = new Date();
        // Helper to calculate start/end date for past months
        const getPastMonthsRange = (offset) => {
            const start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0, 23, 59, 59, 999);
            return { start, end };
        };
        // 1. OVERVIEW STATS (Monthly Revenue, Active Users, Growth Rate, Satisfaction)
        const currentMonthRange = getPastMonthsRange(0);
        const lastMonthRange = getPastMonthsRange(1);
        // Monthly Revenue
        const [currentMonthPayments, lastMonthPayments] = await Promise.all([
            Payment_1.default.find({
                status: "verified",
                createdAt: {
                    $gte: currentMonthRange.start,
                    $lte: currentMonthRange.end,
                },
            }).lean(),
            Payment_1.default.find({
                status: "verified",
                createdAt: { $gte: lastMonthRange.start, $lte: lastMonthRange.end },
            }).lean(),
        ]);
        const realCurrentMonthRevenue = currentMonthPayments.reduce((sum, p) => sum + p.amount, 0);
        const realLastMonthRevenue = lastMonthPayments.reduce((sum, p) => sum + p.amount, 0);
        const currentMonthRevenueVal = realCurrentMonthRevenue;
        const lastMonthRevenueVal = realLastMonthRevenue;
        let revenueDeltaFormatted = "0.0%";
        let revenueDelta = 0;
        if (lastMonthRevenueVal > 0) {
            revenueDelta =
                ((currentMonthRevenueVal - lastMonthRevenueVal) / lastMonthRevenueVal) *
                    100;
            revenueDeltaFormatted =
                (revenueDelta >= 0 ? "+" : "") + revenueDelta.toFixed(1) + "%";
        }
        else if (currentMonthRevenueVal > 0) {
            revenueDeltaFormatted = "+100.0%";
            revenueDelta = 100;
        }
        // Active Users
        const [totalActiveUsers, lastMonthActiveUsers] = await Promise.all([
            User_1.default.countDocuments({ status: "active" }),
            User_1.default.countDocuments({
                status: "active",
                createdAt: { $lt: currentMonthRange.start },
            }),
        ]);
        const currentActiveUsersVal = totalActiveUsers;
        const lastMonthActiveUsersVal = lastMonthActiveUsers;
        let activeUsersDeltaFormatted = "0.0%";
        let activeUsersDelta = 0;
        if (lastMonthActiveUsersVal > 0) {
            activeUsersDelta =
                ((currentActiveUsersVal - lastMonthActiveUsersVal) /
                    lastMonthActiveUsersVal) *
                    100;
            activeUsersDeltaFormatted =
                (activeUsersDelta >= 0 ? "+" : "") + activeUsersDelta.toFixed(1) + "%";
        }
        else if (currentActiveUsersVal > 0) {
            activeUsersDeltaFormatted = "+100.0%";
            activeUsersDelta = 100;
        }
        // Growth Rate
        const [usersCreatedThisMonth, usersCreatedLastMonth, totalUsersStartOfMonth, totalUsersStartOfLastMonth,] = await Promise.all([
            User_1.default.countDocuments({
                createdAt: {
                    $gte: currentMonthRange.start,
                    $lte: currentMonthRange.end,
                },
            }),
            User_1.default.countDocuments({
                createdAt: { $gte: lastMonthRange.start, $lte: lastMonthRange.end },
            }),
            User_1.default.countDocuments({ createdAt: { $lt: currentMonthRange.start } }),
            User_1.default.countDocuments({ createdAt: { $lt: lastMonthRange.start } }),
        ]);
        const currentGrowthRate = totalUsersStartOfMonth > 0
            ? (usersCreatedThisMonth / totalUsersStartOfMonth) * 100
            : 0;
        const lastMonthGrowthRate = totalUsersStartOfLastMonth > 0
            ? (usersCreatedLastMonth / totalUsersStartOfLastMonth) * 100
            : 0;
        const growthRateDelta = currentGrowthRate - lastMonthGrowthRate;
        const growthRateDeltaFormatted = (growthRateDelta >= 0 ? "+" : "") + growthRateDelta.toFixed(1) + "%";
        // Satisfaction (average of course ratings)
        const ratingResult = await Course_1.default.aggregate([
            { $match: { rating: { $gt: 0 } } },
            { $group: { _id: null, avg: { $avg: "$rating" } } },
        ]);
        const avgCourseRating = ratingResult[0]?.avg || 0;
        const satisfactionVal = Math.round(avgCourseRating * 20); // convert out of 5 to percentage
        const overviewStats = [
            {
                label: "Monthly Revenue",
                value: `₹${currentMonthRevenueVal.toLocaleString()}`,
                delta: revenueDeltaFormatted,
                note: "vs last month",
                icon: "TrendingUp",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-500",
                deltaColor: revenueDelta >= 0 ? "text-emerald-600" : "text-red-500",
            },
            {
                label: "Active Users",
                value: currentActiveUsersVal.toLocaleString(),
                delta: activeUsersDeltaFormatted,
                note: "vs last month",
                icon: "Users",
                iconBg: "bg-blue-50",
                iconColor: "text-blue-600",
                deltaColor: activeUsersDelta >= 0 ? "text-emerald-600" : "text-red-500",
            },
            {
                label: "Growth Rate",
                value: `+${Math.round(currentGrowthRate)}%`,
                delta: growthRateDeltaFormatted,
                note: "vs last month",
                icon: "LineChart",
                iconBg: "bg-blue-50",
                iconColor: "text-blue-600",
                deltaColor: growthRateDelta >= 0 ? "text-emerald-600" : "text-red-500",
            },
            {
                label: "Satisfaction",
                value: `${satisfactionVal}%`,
                delta: "0.0%",
                note: "vs last month",
                icon: "ChartColumn",
                iconBg: "bg-orange-50",
                iconColor: "text-orange-500",
                deltaColor: "text-zinc-500",
            },
        ];
        // 2. REVENUE OVERVIEW (Past 6 Months)
        const monthNames = [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec",
        ];
        const revenueMonths = [];
        const courseRevenuePoints = [];
        const jobRevenuePoints = [];
        const totalRevenuePoints = [];
        for (let i = 5; i >= 0; i--) {
            const range = getPastMonthsRange(i);
            const labelDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
            revenueMonths.push(monthNames[labelDate.getMonth()]);
            const monthlyPayments = await Payment_1.default.find({
                status: "verified",
                createdAt: { $gte: range.start, $lte: range.end },
            })
                .populate("user", "userType")
                .lean();
            let courseRev = 0;
            let jobRev = 0;
            for (const pay of monthlyPayments) {
                const uType = pay.user?.userType;
                if (uType === "student") {
                    courseRev += pay.amount;
                }
                else if (uType === "jobseeker" || uType === "agency") {
                    jobRev += pay.amount;
                }
                else {
                    courseRev += pay.amount / 2;
                    jobRev += pay.amount / 2;
                }
            }
            courseRevenuePoints.push(courseRev);
            jobRevenuePoints.push(jobRev);
            totalRevenuePoints.push(courseRev + jobRev);
        }
        const revenueSeries = [
            {
                name: "Total Revenue",
                color: "#4F8CFF",
                fill: "rgba(79, 140, 255, 0.18)",
                points: totalRevenuePoints,
            },
            {
                name: "Course Revenue",
                color: "#20C997",
                fill: "rgba(32, 201, 151, 0.12)",
                points: courseRevenuePoints,
            },
            {
                name: "Job Revenue",
                color: "#F59E0B",
                fill: "rgba(245, 158, 11, 0.1)",
                points: jobRevenuePoints,
            },
        ];
        // 3. GROWTH TRENDS (Past 4 Weeks)
        const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
        const studentGrowthPoints = [];
        const jobseekerGrowthPoints = [];
        const companyGrowthPoints = [];
        for (let i = 3; i >= 0; i--) {
            const targetDate = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
            const [realStudents, realJobseekers, realCompanies] = await Promise.all([
                User_1.default.countDocuments({
                    userType: "student",
                    createdAt: { $lte: targetDate },
                }),
                User_1.default.countDocuments({
                    userType: "jobseeker",
                    createdAt: { $lte: targetDate },
                }),
                User_1.default.countDocuments({
                    userType: "agency",
                    createdAt: { $lte: targetDate },
                }),
            ]);
            studentGrowthPoints.push(realStudents);
            jobseekerGrowthPoints.push(realJobseekers);
            companyGrowthPoints.push(realCompanies);
        }
        const growthSeries = [
            { name: "Students", color: "#4F8CFF", points: studentGrowthPoints },
            { name: "Job Seekers", color: "#20C997", points: jobseekerGrowthPoints },
            { name: "Companies", color: "#F59E0B", points: companyGrowthPoints },
        ];
        // 4. JOB POSTING STATUS
        const [realActiveJobsCount, realClosedJobsCount, realPendingJobsCount, realDraftJobsCount,] = await Promise.all([
            Job_1.default.countDocuments({ status: "Active" }),
            Job_1.default.countDocuments({ status: "Closed" }),
            Job_1.default.countDocuments({ status: "Pending" }),
            Job_1.default.countDocuments({ status: "Draft" }),
        ]);
        const jobPostingStatus = [
            { label: "Active", value: realActiveJobsCount, color: "#4F8CFF" },
            { label: "Pending", value: realPendingJobsCount, color: "#F59E0B" },
            { label: "Closed", value: realClosedJobsCount, color: "#6B7280" },
            { label: "Draft", value: realDraftJobsCount, color: "#EC4899" },
        ];
        // 5. COURSE ENROLLMENTS (Top course names and enrollment count)
        const dbEnrollments = await Enrollment_1.default.aggregate([
            { $group: { _id: "$courseId", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
            {
                $lookup: {
                    from: "courses",
                    localField: "_id",
                    foreignField: "_id",
                    as: "course",
                },
            },
            { $unwind: "$course" },
        ]);
        const courseEnrollmentsList = dbEnrollments.map((e) => ({
            label: e.course.title,
            value: e.count,
        }));
        if (courseEnrollmentsList.length < 5) {
            const excludedIds = dbEnrollments.map((e) => e._id);
            const otherCourses = await Course_1.default.find({ _id: { $nin: excludedIds } })
                .limit(5 - courseEnrollmentsList.length)
                .lean();
            for (const c of otherCourses) {
                courseEnrollmentsList.push({
                    label: c.title,
                    value: 0,
                });
            }
        }
        // 6. PLATFORM USAGE DISTRIBUTION
        const [totalStudents, totalJobseekers, totalAgencies] = await Promise.all([
            User_1.default.countDocuments({ userType: "student", status: "active" }),
            User_1.default.countDocuments({ userType: "jobseeker", status: "active" }),
            User_1.default.countDocuments({ userType: "agency", status: "active" }),
        ]);
        const totalActive = totalStudents + totalJobseekers + totalAgencies;
        let learningPortalPct = 0;
        let jobPortalPct = 0;
        let companyPortalPct = 0;
        if (totalActive > 0) {
            learningPortalPct = Math.round((totalStudents / totalActive) * 100);
            jobPortalPct = Math.round((totalJobseekers / totalActive) * 100);
            companyPortalPct = 100 - (learningPortalPct + jobPortalPct);
        }
        const platformUsage = [
            { label: "Learning Portal", value: learningPortalPct, color: "#1EB980" },
            { label: "Job Portal", value: jobPortalPct, color: "#4F8CFF" },
            { label: "Company Portal", value: companyPortalPct, color: "#F59E0B" },
        ];
        // 7. TOP PERFORMING COURSES
        const dbTopCourses = await Course_1.default.find()
            .sort({ enrolled: -1, rating: -1 })
            .limit(5)
            .lean();
        const totalStudentPaymentsResult = await Payment_1.default.aggregate([
            {
                $lookup: {
                    from: "users",
                    localField: "user",
                    foreignField: "_id",
                    as: "userObj",
                },
            },
            { $unwind: "$userObj" },
            { $match: { status: "verified", "userObj.userType": "student" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]);
        const totalStudentRevenue = totalStudentPaymentsResult[0]?.total || 0;
        const totalEnrollmentsCount = await Enrollment_1.default.countDocuments();
        const revenuePerEnrollment = totalEnrollmentsCount > 0
            ? totalStudentRevenue / totalEnrollmentsCount
            : 0;
        const topCoursesList = dbTopCourses.map((c, i) => {
            const courseEnrolled = c.enrolled || 0;
            const courseRev = Math.round(courseEnrolled * revenuePerEnrollment);
            return {
                rank: i + 1,
                name: c.title,
                meta: `${courseEnrolled} students`,
                revenue: `₹${courseRev.toLocaleString()}`,
                rating: c.rating ? c.rating.toFixed(1) : "0.0",
            };
        });
        // 8. TOP HIRING COMPANIES
        const dbTopCompanies = await Job_1.default.aggregate([
            {
                $group: {
                    _id: "$company",
                    jobCount: { $sum: 1 },
                    appCount: { $sum: "$applications" },
                },
            },
            { $sort: { jobCount: -1, appCount: -1 } },
            { $limit: 5 },
        ]);
        const topCompaniesList = dbTopCompanies.map((comp, i) => ({
            rank: i + 1,
            name: comp._id,
            jobs: `${comp.jobCount} jobs posted`,
            applications: `${comp.appCount} applications`,
        }));
        // 9. FOOTER STATS
        const [realTotalCourses, realActiveJobs, realAvgPayResult, realCoursesCreatedThisMonth, realJobsCreatedThisMonth,] = await Promise.all([
            Course_1.default.countDocuments(),
            Job_1.default.countDocuments({ status: "Active" }),
            Payment_1.default.aggregate([
                { $match: { status: "verified" } },
                { $group: { _id: null, avg: { $avg: "$amount" } } },
            ]),
            Course_1.default.countDocuments({
                createdAt: {
                    $gte: currentMonthRange.start,
                    $lte: currentMonthRange.end,
                },
            }),
            Job_1.default.countDocuments({
                createdAt: {
                    $gte: currentMonthRange.start,
                    $lte: currentMonthRange.end,
                },
            }),
        ]);
        const realAvgPay = realAvgPayResult[0]?.avg || 0;
        const avgTxVal = Math.round(realAvgPay);
        const footerStats = [
            {
                label: "Total Courses",
                value: realTotalCourses.toString(),
                note: `+${realCoursesCreatedThisMonth} this month`,
                icon: "BookOpen",
                iconBg: "bg-blue-50",
                iconColor: "text-blue-600",
            },
            {
                label: "Active Jobs",
                value: realActiveJobs.toString(),
                note: `+${realJobsCreatedThisMonth} this month`,
                icon: "Briefcase",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-600",
            },
            {
                label: "Avg. Transaction",
                value: `₹${avgTxVal}`,
                note: "From verified payments",
                icon: "DollarSign",
                iconBg: "bg-violet-50",
                iconColor: "text-violet-600",
            },
        ];
        res.status(200).json({
            success: true,
            data: {
                overviewStats,
                revenueSeries,
                growthSeries,
                jobPostingStatus,
                courseEnrollments: courseEnrollmentsList,
                platformUsage,
                topCourses: topCoursesList,
                topCompanies: topCompaniesList,
                footerStats,
                months: revenueMonths,
                weeks,
            },
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch reports and analytics data",
        });
    }
};
exports.getReportsAnalytics = getReportsAnalytics;
const getPayments = async (req, res) => {
    try {
        const { search, type, status, page, limit } = req.query;
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;
        const filter = {};
        if (type) {
            if (type === "Course") {
                filter.type = "course";
            }
            else if (type === "Assessment") {
                filter.type = "registration";
            }
            else if (type === "Internship") {
                filter.type = "internship";
            }
        }
        if (status) {
            if (status === "Completed") {
                filter.status = "verified";
            }
            else if (status === "Pending") {
                filter.status = "pending";
            }
            else if (status === "Failed") {
                filter.status = "failed";
            }
            else if (status === "Refunded") {
                filter.status = "refunded";
            }
            else if (status === "Refund Requested") {
                filter.refundStatus = "requested";
            }
            else if (status === "Refund Rejected") {
                filter.refundStatus = "rejected";
            }
        }
        // Search filter
        if (search) {
            const matchingUsers = await User_1.default.find({
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                ],
            }).select("_id");
            const userIds = matchingUsers.map((u) => u._id);
            const matchingCourses = await Course_1.default.find({
                title: { $regex: search, $options: "i" },
            }).select("_id");
            const courseIds = matchingCourses.map((c) => c._id);
            const matchingInternships = await Internship_1.default.find({
                title: { $regex: search, $options: "i" },
            }).select("_id");
            const internshipIds = matchingInternships.map((i) => i._id);
            filter.$or = [
                { user: { $in: userIds } },
                { courseId: { $in: courseIds } },
                { internshipId: { $in: internshipIds } },
                { utrNumber: { $regex: search, $options: "i" } },
            ];
        }
        const totalPayments = await Payment_1.default.countDocuments(filter);
        const rawPayments = await Payment_1.default.find(filter)
            .populate("user", "name email userType")
            .populate("courseId", "title price type")
            .populate("internshipId", "title fee")
            .sort("-createdAt")
            .skip(skip)
            .limit(limitNum)
            .lean();
        const formattedPayments = await Promise.all(rawPayments.map(async (p) => {
            let typeOutput = p.type === "course"
                ? "Course"
                : p.type === "internship"
                    ? "Internship"
                    : "Assessment";
            let item = "Jobseeker Registration Fee";
            if (p.user?.userType === "student") {
                item = "Student Registration Fee";
            }
            let coursePrice = 1000;
            let originalPrice = coursePrice;
            let isWaiverApproved = false;
            let waiverReducedFee = null;
            if (p.type === "course" && p.courseId) {
                item = p.courseId.title;
                coursePrice = p.courseId.price ?? 0;
                originalPrice = coursePrice;
                if (p.courseId.type === "Workshop") {
                    typeOutput = "Workshop";
                }
                const uId = p.user?._id || p.user;
                const cId = p.courseId?._id || p.courseId;
                if (uId && cId) {
                    const Enrollment = require("../models/Enrollment").default;
                    const enrollment = await Enrollment.findOne({
                        courseId: cId,
                        studentId: uId,
                    }).lean();
                    if (enrollment?.waiverRequest?.status === "Approved") {
                        isWaiverApproved = true;
                        waiverReducedFee = enrollment.waiverRequest.reducedFee ?? 0;
                        if (enrollment.finalPrice !== undefined && enrollment.finalPrice !== null) {
                            coursePrice = Number(enrollment.finalPrice);
                        }
                    }
                }
            }
            else if (p.type === "internship" && p.internshipId) {
                item = p.internshipId.title;
                coursePrice = p.internshipId.fee ?? 0;
                originalPrice = coursePrice;
                const uId = p.user?._id || p.user;
                const iId = p.internshipId?._id || p.internshipId;
                if (uId && iId) {
                    const application = await InternshipApplication_1.default.findOne({
                        internshipId: iId,
                        studentId: uId,
                    }).lean();
                    if (application) {
                        if (application.waiverRequest?.status === "Approved") {
                            isWaiverApproved = true;
                            waiverReducedFee = application.waiverRequest.reducedFee ?? 0;
                        }
                        if (application.finalFee !== undefined && application.finalFee !== null) {
                            coursePrice = Number(application.finalFee);
                        }
                        if (application.originalFee !== undefined && application.originalFee !== null) {
                            originalPrice = Number(application.originalFee);
                        }
                    }
                }
            }
            const name = p.user?.name || "Unknown User";
            const initials = name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();
            let statusStr = "Pending";
            if (p.status === "verified")
                statusStr = "Completed";
            if (p.status === "failed")
                statusStr = "Failed";
            if (p.status === "refunded")
                statusStr = "Refunded";
            const formattedDate = new Date(p.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });
            // Fetch transaction history for same user and course/internship/registration
            let history = [];
            if (p.user) {
                const query = { user: p.user._id };
                if (p.courseId)
                    query.courseId = p.courseId._id;
                else if (p.internshipId)
                    query.internshipId = p.internshipId._id;
                else if (p.type === "registration")
                    query.type = "registration";
                const otherPayments = await Payment_1.default.find(query).sort("-createdAt").lean();
                history = otherPayments.map((op) => ({
                    id: op._id.toString(),
                    amount: op.amount,
                    utrNumber: op.utrNumber,
                    status: op.status === "verified" ? "Completed" : op.status === "failed" ? "Failed" : op.status === "refunded" ? "Refunded" : "Pending",
                    date: new Date(op.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                    }),
                }));
            }
            return {
                id: p._id.toString(),
                transactionId: p.utrNumber,
                receiptUrl: p.receiptUrl || "",
                user: {
                    name,
                    email: p.user?.email || "",
                    avatar: initials,
                },
                type: typeOutput,
                item,
                amount: p.amount,
                coursePrice,
                originalPrice,
                isWaiverApproved,
                waiverReducedFee,
                paymentMethod: "UPI / Bank Transfer",
                date: formattedDate,
                status: statusStr,
                billingDetails: p.billingDetails || null,
                refundStatus: p.refundStatus || "none",
                refundRequestReason: p.refundRequestReason || "",
                refundRejectReason: p.refundRejectReason || "",
                refundAccountDetails: p.refundAccountDetails || "",
                history,
            };
        }));
        // Compute Stats
        const [allPayments, totalPending, totalFailed, totalCompleted, totalRefunded,] = await Promise.all([
            Payment_1.default.find({ status: "verified" }).lean(),
            Payment_1.default.countDocuments({ status: "pending" }),
            Payment_1.default.countDocuments({ status: "failed" }),
            Payment_1.default.countDocuments({ status: "verified" }),
            Payment_1.default.countDocuments({ status: "refunded" }),
        ]);
        let totalRevenue = 0;
        let courseRevenue = 0;
        let assessmentRevenue = 0;
        for (const p of allPayments) {
            totalRevenue += p.amount;
            if (p.type === "course") {
                courseRevenue += p.amount;
            }
            else {
                assessmentRevenue += p.amount;
            }
        }
        const mainStats = [
            {
                label: "Total Revenue",
                value: `₹${totalRevenue.toLocaleString()}`,
                change: 0,
                icon: "IndianRupee",
                iconBg: "bg-blue-50",
                iconColor: "text-blue-600",
            },
            {
                label: "Course Revenue",
                value: `₹${courseRevenue.toLocaleString()}`,
                change: 0,
                icon: "BookOpen",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-600",
            },
            {
                label: "Assessment Revenue",
                value: `₹${assessmentRevenue.toLocaleString()}`,
                change: 0,
                icon: "FileText",
                iconBg: "bg-purple-50",
                iconColor: "text-purple-600",
            },
            {
                label: "Completed",
                value: totalCompleted,
                change: 0,
                icon: "CheckCircle2",
                iconBg: "bg-emerald-50",
                iconColor: "text-emerald-600",
            },
        ];
        const statusStats = [
            {
                label: "Completed",
                count: totalCompleted,
                icon: "CheckCircle2",
                color: "text-emerald-600",
                bg: "bg-emerald-50",
            },
            {
                label: "Pending",
                count: totalPending,
                icon: "Clock",
                color: "text-amber-500",
                bg: "bg-amber-50",
            },
            {
                label: "Failed",
                count: totalFailed,
                icon: "XCircle",
                color: "text-red-500",
                bg: "bg-red-50",
            },
            {
                label: "Refunded",
                count: totalRefunded,
                icon: "AlertTriangle",
                color: "text-orange-500",
                bg: "bg-orange-50",
            },
        ];
        res.status(200).json({
            success: true,
            payments: formattedPayments,
            total: totalPayments,
            totalPages: Math.ceil(totalPayments / limitNum),
            currentPage: pageNum,
            limit: limitNum,
            stats: {
                mainStats,
                statusStats,
                revenueData: [
                    {
                        label: "Course Revenue",
                        amount: courseRevenue,
                        percentage: totalRevenue > 0
                            ? parseFloat(((courseRevenue / totalRevenue) * 100).toFixed(1))
                            : 0,
                        icon: "BookOpen",
                        color: "bg-emerald-500",
                        iconColor: "text-emerald-600",
                        iconBg: "bg-emerald-50",
                    },
                    {
                        label: "Assessment Revenue",
                        amount: assessmentRevenue,
                        percentage: totalRevenue > 0
                            ? parseFloat(((assessmentRevenue / totalRevenue) * 100).toFixed(1))
                            : 0,
                        icon: "FileText",
                        color: "bg-purple-500",
                        iconColor: "text-purple-600",
                        iconBg: "bg-purple-50",
                    },
                ],
            },
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch payments data",
        });
    }
};
exports.getPayments = getPayments;
const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, rejectionReason, amount } = req.body;
        if (!["verified", "failed"].includes(status)) {
            res.status(400).json({ success: false, message: "Invalid status value" });
            return;
        }
        const payment = await Payment_1.default.findById(id);
        if (!payment) {
            res.status(404).json({ success: false, message: "Payment not found" });
            return;
        }
        payment.status = status;
        if (status === "failed") {
            payment.rejectionReason = rejectionReason || "";
        }
        else if (status === "verified" && amount !== undefined) {
            const parsedAmount = Number(amount);
            if (!isNaN(parsedAmount) && parsedAmount > 0) {
                payment.amount = parsedAmount;
            }
        }
        await payment.save();
        // ---- Send SMS and Email if verified ----
        if (status === "verified" && payment.user) {
            try {
                const User = require("../models/User").default;
                const user = await User.findById(payment.user);
                if (user) {
                    const { sendPaymentSuccessSMS, sendPaymentSuccessEmail, } = require("../services/msg91");
                    let smsType = null;
                    let itemName = "Registration Fee";
                    if (payment.type === "course" || payment.type === "internship") {
                        smsType = "course";
                        if (payment.type === "course" && payment.courseId) {
                            const Course = require("../models/Course").default;
                            const course = await Course.findById(payment.courseId).lean();
                            if (course)
                                itemName = course.title;
                        }
                        else if (payment.type === "internship" &&
                            payment.internshipId) {
                            const Internship = require("../models/Internship").default;
                            const internship = await Internship.findById(payment.internshipId).lean();
                            if (internship)
                                itemName = internship.title;
                        }
                    }
                    else if (payment.type === "registration") {
                        smsType = "registration";
                    }
                    if (user.phone && smsType) {
                        await sendPaymentSuccessSMS(user.phone, smsType, {
                            name: user.name || "User",
                            amount: payment.amount,
                            number: payment.utrNumber || payment._id.toString(),
                        });
                    }
                    if (user.email) {
                        await sendPaymentSuccessEmail(user.email, {
                            name: user.name || "User",
                            amount: payment.amount,
                            number: payment.utrNumber || payment._id.toString(),
                            item: itemName,
                        });
                    }
                }
            }
            catch (err) {
                console.warn(`[Verification Notification Error] Failed to send success notifications: ${err.message}`);
            }
        }
        // If verified and type is course, enroll student
        if (status === "verified" &&
            payment.type === "course" &&
            payment.courseId) {
            const Enrollment = require("../models/Enrollment").default;
            const Course = require("../models/Course").default;
            // Calculate total verified paid for this course
            const verifiedPayments = await Payment_1.default.find({
                user: payment.user,
                courseId: payment.courseId,
                status: "verified",
                type: "course",
            });
            const totalVerifiedPaid = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);
            const enrollment = await Enrollment.findOne({
                courseId: payment.courseId,
                studentId: payment.user,
            });
            const course = await Course.findById(payment.courseId);
            const basePrice = course ? (course.price ?? 0) : 0;
            const GST_RATE = 0.18;
            const gstAmount = Math.round(basePrice * GST_RATE);
            const totalWithGst = basePrice + gstAmount;
            const requiredPrice = (enrollment && enrollment.finalPrice !== undefined)
                ? enrollment.finalPrice
                : totalWithGst;
            if (totalVerifiedPaid >= requiredPrice) {
                // Upsert enrollment
                await Enrollment.findOneAndUpdate({ courseId: payment.courseId, studentId: payment.user }, {
                    courseId: payment.courseId,
                    studentId: payment.user,
                    enrolledDate: new Date(),
                    status: "On Track",
                }, { upsert: true, new: true });
                // Increment course enrolled count
                await Course.findByIdAndUpdate(payment.courseId, {
                    $inc: { enrolled: 1 },
                });
                // Log student activity
                const StudentActivity = require("../models/StudentActivity").default;
                await StudentActivity.create({
                    studentId: payment.user,
                    text: `Approved enrollment in ${course ? course.title : "Course"}.`,
                });
            }
        }
        // If verified and type is internship, approve registration
        if (status === "verified" &&
            payment.type === "internship" &&
            payment.internshipId) {
            const InternshipApplication = require("../models/InternshipApplication").default;
            const application = await InternshipApplication.findOne({
                internshipId: payment.internshipId,
                studentId: payment.user,
            });
            if (application) {
                const verifiedPayments = await Payment_1.default.find({
                    user: payment.user,
                    internshipId: payment.internshipId,
                    status: "verified",
                    type: "internship",
                });
                const totalVerifiedPaid = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);
                const basePrice = application.finalFee ?? 0;
                const GST_RATE = 0.18;
                const gstAmount = Math.round(basePrice * GST_RATE);
                const totalWithGst = basePrice + gstAmount;
                if (totalVerifiedPaid >= totalWithGst) {
                    application.status = "Registered";
                    application.paymentId = payment._id;
                    await application.save();
                    // Log student activity
                    const StudentActivity = require("../models/StudentActivity").default;
                    await StudentActivity.create({
                        studentId: payment.user,
                        text: `Approved registration payment for internship.`,
                    });
                }
            }
        }
        res.json({
            success: true,
            message: `Payment status updated to ${status} successfully.`,
            payment,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to update payment status",
        });
    }
};
exports.updatePaymentStatus = updatePaymentStatus;
const getAdminDashboard = async (req, res) => {
    try {
        const now = new Date();
        const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        // 1. Overview Stats & Growth
        const [totalUsers, usersBeforeThisMonth, activeJobs, activeJobsBeforeThisMonth, totalCourses, coursesBeforeThisMonth, totalCompanies, companiesBeforeThisMonth,] = await Promise.all([
            User_1.default.countDocuments(),
            User_1.default.countDocuments({ createdAt: { $lt: startOfThisMonth } }),
            Job_1.default.countDocuments({ status: "Active" }),
            Job_1.default.countDocuments({
                status: "Active",
                createdAt: { $lt: startOfThisMonth },
            }),
            Course_1.default.countDocuments(),
            Course_1.default.countDocuments({ createdAt: { $lt: startOfThisMonth } }),
            User_1.default.countDocuments({ userType: "agency" }),
            User_1.default.countDocuments({
                userType: "agency",
                createdAt: { $lt: startOfThisMonth },
            }),
        ]);
        const usersThisMonth = totalUsers - usersBeforeThisMonth;
        const activeJobsThisMonth = activeJobs - activeJobsBeforeThisMonth;
        const coursesThisMonth = totalCourses - coursesBeforeThisMonth;
        const companiesThisMonth = totalCompanies - companiesBeforeThisMonth;
        const calculateGrowth = (thisMonth, beforeThisMonth) => {
            if (beforeThisMonth === 0) {
                return thisMonth > 0 ? 100 : 0;
            }
            return parseFloat(((thisMonth / beforeThisMonth) * 100).toFixed(1));
        };
        const stats = [
            {
                label: "Total Users",
                value: totalUsers,
                change: calculateGrowth(usersThisMonth, usersBeforeThisMonth),
            },
            {
                label: "Active Jobs",
                value: activeJobs,
                change: calculateGrowth(activeJobsThisMonth, activeJobsBeforeThisMonth),
            },
            {
                label: "Total Courses",
                value: totalCourses,
                change: calculateGrowth(coursesThisMonth, coursesBeforeThisMonth),
            },
            {
                label: "Companies",
                value: totalCompanies,
                change: calculateGrowth(companiesThisMonth, companiesBeforeThisMonth),
            },
        ];
        // 2. Today's Summary
        const [newUsersToday, newJobsToday, applicationsToday, enrollmentsToday] = await Promise.all([
            User_1.default.countDocuments({ createdAt: { $gte: startOfToday } }),
            Job_1.default.countDocuments({ createdAt: { $gte: startOfToday } }),
            JobApplication_1.default.countDocuments({ createdAt: { $gte: startOfToday } }),
            Enrollment_1.default.countDocuments({ enrolledDate: { $gte: startOfToday } }),
        ]);
        const todaySummary = [
            { label: "New Users", value: newUsersToday },
            { label: "New Jobs", value: newJobsToday },
            { label: "Applications", value: applicationsToday },
            { label: "Course Enrollments", value: enrollmentsToday },
        ];
        // 3. Recent Applications (limit 4)
        const recentApps = await JobApplication_1.default.find()
            .sort({ appliedDate: -1 })
            .limit(4)
            .populate("jobId", "title company")
            .lean();
        const recentApplications = recentApps.map((app) => {
            let roleDisplay = app.role || "Applicant";
            if (app.jobId) {
                const jobTitle = app.jobId.title || "Job";
                const companyName = app.jobId.company || "Company";
                roleDisplay = `${jobTitle} at ${companyName}`;
            }
            return {
                _id: app._id.toString(),
                name: app.applicantName,
                role: roleDisplay,
                appliedDate: app.appliedDate || app.createdAt,
            };
        });
        res.status(200).json({
            success: true,
            stats,
            todaySummary,
            recentApplications,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch admin dashboard data",
        });
    }
};
exports.getAdminDashboard = getAdminDashboard;
// PUT /api/admin/profile
const updateAdminProfile = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { fullName, phone, username } = req.body;
        const user = await User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        if (fullName)
            user.name = fullName;
        if (phone !== undefined) {
            const phoneRegex = /^\d{10}$/;
            if (phone && !phoneRegex.test(phone)) {
                res
                    .status(400)
                    .json({
                    success: false,
                    message: "Phone number must be exactly 10 digits",
                });
                return;
            }
            if (phone) {
                const existingPhone = await User_1.default.findOne({
                    phone,
                    _id: { $ne: userId },
                });
                if (existingPhone) {
                    res
                        .status(409)
                        .json({ success: false, message: "Phone number already in use" });
                    return;
                }
            }
            user.phone = phone;
        }
        if (username !== undefined) {
            if (username !== user.username) {
                if (username) {
                    const taken = await User_1.default.findOne({ username });
                    if (taken) {
                        res
                            .status(409)
                            .json({ success: false, message: "Username already taken" });
                        return;
                    }
                }
                user.username = username;
            }
        }
        await user.save();
        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                name: user.name,
                email: user.email,
                phone: user.phone,
                username: user.username,
            },
        });
    }
    catch (error) {
        console.error("updateAdminProfile error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.updateAdminProfile = updateAdminProfile;
// ======================= REFUND PAYMENT =======================
const refundPayment = async (req, res) => {
    try {
        const { id } = req.params;
        const { refundUtrNumber, refundReason } = req.body;
        if (!refundUtrNumber) {
            res
                .status(400)
                .json({ success: false, message: "Refund UTR Number is required" });
            return;
        }
        const Payment = require("../models/Payment").default;
        const payment = await Payment.findById(id);
        if (!payment) {
            res.status(404).json({ success: false, message: "Payment not found" });
            return;
        }
        if (payment.status !== "verified") {
            res
                .status(400)
                .json({
                success: false,
                message: "Only verified payments can be refunded",
            });
            return;
        }
        payment.status = "refunded";
        payment.refundStatus = "none";
        payment.refundUtrNumber = refundUtrNumber;
        payment.refundReason = refundReason || "No reason provided";
        payment.refundDate = new Date();
        await payment.save();
        // Revoke course access
        if (payment.type === "course" && payment.courseId && payment.user) {
            const Enrollment = require("../models/Enrollment").default;
            const Course = require("../models/Course").default;
            const StudentActivity = require("../models/StudentActivity").default;
            await Enrollment.findOneAndDelete({
                courseId: payment.courseId,
                studentId: payment.user,
            });
            await Course.findByIdAndUpdate(payment.courseId, {
                $inc: { enrolled: -1 },
            });
            await StudentActivity.create({
                studentId: payment.user,
                text: `Course enrollment removed due to payment refund.`,
            });
        }
        // Revoke internship access
        if (payment.type === "internship" &&
            payment.internshipId &&
            payment.user) {
            const InternshipApplication = require("../models/InternshipApplication").default;
            const StudentActivity = require("../models/StudentActivity").default;
            await InternshipApplication.findOneAndUpdate({
                internshipId: payment.internshipId,
                studentId: payment.user,
            }, { status: "Pending" });
            await StudentActivity.create({
                studentId: payment.user,
                text: `Internship registration reverted to pending due to payment refund.`,
            });
        }
        // Send SMS & Email if user exists
        if (payment.user) {
            try {
                const User = require("../models/User").default;
                const user = await User.findById(payment.user);
                if (user) {
                    const { sendPaymentRefundSMS, sendPaymentRefundEmail, } = require("../services/msg91");
                    let itemName = "Registration Fee";
                    if (payment.type === "course" && payment.courseId) {
                        const Course = require("../models/Course").default;
                        const course = await Course.findById(payment.courseId).lean();
                        if (course)
                            itemName = course.title;
                    }
                    else if (payment.type === "internship" &&
                        payment.internshipId) {
                        const Internship = require("../models/Internship").default;
                        const internship = await Internship.findById(payment.internshipId).lean();
                        if (internship)
                            itemName = internship.title;
                    }
                    const variables = {
                        name: user.name || "User",
                        amount: payment.amount,
                        utr: refundUtrNumber,
                        item: itemName,
                    };
                    if (user.phone) {
                        await sendPaymentRefundSMS(user.phone, variables);
                    }
                    if (user.email) {
                        await sendPaymentRefundEmail(user.email, variables);
                    }
                }
            }
            catch (err) {
                console.warn(`[Refund Execution Notification Error] Failed to send refund notifications: ${err.message}`);
            }
        }
        res
            .status(200)
            .json({ success: true, message: "Payment refunded successfully" });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to refund payment",
        });
    }
};
exports.refundPayment = refundPayment;
// ======================= REJECT REFUND =======================
const rejectRefund = async (req, res) => {
    try {
        const { id } = req.params;
        const { rejectReason } = req.body;
        if (!rejectReason) {
            res
                .status(400)
                .json({ success: false, message: "Rejection reason is required" });
            return;
        }
        const Payment = require("../models/Payment").default;
        const payment = await Payment.findById(id);
        if (!payment) {
            res.status(404).json({ success: false, message: "Payment not found" });
            return;
        }
        if (payment.refundStatus !== "requested") {
            res
                .status(400)
                .json({
                success: false,
                message: "No refund requested for this payment",
            });
            return;
        }
        payment.refundStatus = "rejected";
        payment.refundRejectReason = rejectReason;
        await payment.save();
        res
            .status(200)
            .json({
            success: true,
            message: "Refund request rejected successfully",
            payment,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to reject refund",
        });
    }
};
exports.rejectRefund = rejectRefund;
//# sourceMappingURL=adminController.js.map