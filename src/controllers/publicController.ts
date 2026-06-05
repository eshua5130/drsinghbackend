import { Request, Response } from "express";
import Job from "../models/Job";
import Course from "../models/Course";
import ContactInquiry from "../models/ContactInquiry";
import FAQ from "../models/FAQ";
import Testimonial from "../models/Testimonial";
import Leadership from "../models/Leadership";

// Seed default jobs if database is empty
const seedDefaultJobs = async () => {
  const count = await Job.countDocuments();
  if (count === 0) {
    const dummyJobs = [
      {
        title: "Senior Software Engineer",
        company: "TechCorp Solutions",
        location: "San Francisco, CA",
        salary: "$120k - $180k",
        jobType: "Full-time",
        category: "Software Engineer",
        description: "We are looking for a Senior Software Engineer to build scalable web applications. You will collaborate with cross-functional teams to design, develop, and deploy high-quality software solutions.",
        requirements: ["5+ years of software development experience", "Proficiency in Node.js, React, and TypeScript", "Strong understanding of cloud platforms (AWS/GCP)"],
        responsibilities: ["Architect and write clean, maintainable code", "Mentor junior and mid-level developers", "Optimize application performance and reliability"],
        niceToHave: ["Experience with Docker and Kubernetes", "Familiarity with GraphQL"],
        skills: ["React / Next.js", "TypeScript", "Node.js / Express", "Git / Version Control", "Docker"],
        benefits: ["Comprehensive health insurance", "Flexible working hours", "Annual learning budget"],
        workMode: "Hybrid",
        employmentLevel: "Senior Level",
        experience: "5+ years",
        education: "Bachelor's in Computer Science",
        status: "Active",
      },
      {
        title: "Product Manager",
        company: "Innovation Labs Inc.",
        location: "New York, NY",
        salary: "$130k - $160k",
        jobType: "Full-time",
        category: "Computer Operator",
        description: "Join our team as a Product Manager and lead the vision, strategy, and execution of our core products. You will define the roadmap and work closely with engineering and design.",
        requirements: ["3+ years of product management experience", "Strong analytical and communication skills", "Proven track record of launching successful tech products"],
        responsibilities: ["Define product requirements and user stories", "Conduct market research and user feedback sessions", "Align stakeholders around product roadmap"],
        niceToHave: ["Background in UI/UX design or software engineering"],
        skills: ["Word Processing", "Spreadsheets", "Presentations", "Report Generation"],
        benefits: ["Equity options", "Unlimited PTO", "Wellness programs"],
        workMode: "Hybrid",
        employmentLevel: "Mid-Senior",
        experience: "3+ years",
        education: "Bachelor's in Business or Tech",
        status: "Active",
      },
      {
        title: "UX/UI Designer",
        company: "Creative Studios",
        location: "Remote",
        salary: "$90k - $120k",
        jobType: "Full-time",
        category: "Software Engineer",
        description: "We are seeking a creative UX/UI Designer to craft delightful digital experiences. You will design user interfaces, build prototypes, and conduct usability testing.",
        requirements: ["2+ years of UI/UX design experience", "Stunning portfolio showing web & mobile designs", "Expertise in Figma and Adobe Creative Suite"],
        responsibilities: ["Create wireframes, mockups, and interactive prototypes", "Translate user research findings into practical UI features", "Collaborate with developers to ensure design fidelity"],
        niceToHave: ["Basic understanding of HTML/CSS"],
        skills: ["HTML / CSS", "Tailwind CSS", "React / Next.js"],
        benefits: ["100% remote work", "Home office stipend", "Health and dental coverage"],
        workMode: "Remote",
        employmentLevel: "Mid Level",
        experience: "2+ years",
        education: "Degree in Design or equivalent experience",
        status: "Active",
      },
      {
        title: "Data Scientist",
        company: "Analytics Pro",
        location: "Boston, MA",
        salary: "$110k - $150k",
        jobType: "Full-time",
        category: "Software Engineer",
        description: "Use advanced statistical modeling and machine learning to extract insights from complex datasets and drive business value for our enterprise customers.",
        requirements: ["2+ years of data science experience", "Strong coding skills in Python and SQL", "Experience with machine learning frameworks (Scikit-Learn, TensorFlow)"],
        responsibilities: ["Build predictive models and machine learning pipelines", "Perform exploratory data analysis and present insights", "Design A/B tests to measure feature impact"],
        niceToHave: ["Master's or PhD in a quantitative field"],
        skills: ["Python", "SQL", "MongoDB"],
        benefits: ["Competitive base salary + bonus", "Generous retirement match", "Commuter benefits"],
        workMode: "Hybrid",
        employmentLevel: "Senior Level",
        experience: "2+ years",
        education: "Master's in Statistics or CS",
        status: "Active",
      },
      {
        title: "Marketing Manager",
        company: "Growth Agency",
        location: "Los Angeles, CA",
        salary: "$85k - $115k",
        jobType: "Full-time",
        category: "Computer Operator",
        description: "We are looking for a Marketing Manager to design and execute digital campaigns across multiple channels to drive brand awareness and customer acquisition.",
        requirements: ["3+ years of digital marketing experience", "Proficiency in SEO, SEM, and social media advertising", "Excellent written and verbal communication"],
        responsibilities: ["Plan and run growth marketing campaigns", "Analyze campaign performance metrics and optimize budget", "Coordinate content creation for blogs and newsletters"],
        niceToHave: ["Experience with HTML/CSS and basic graphic design"],
        skills: ["Formatting", "Report Generation", "Presentations"],
        benefits: ["Health, Vision & Dental plans", "Regular team retreats", "Flexible hours"],
        workMode: "On-site",
        employmentLevel: "Mid Level",
        experience: "3+ years",
        education: "Bachelor's in Marketing or Communication",
        status: "Active",
      },
      {
        title: "DevOps Engineer",
        company: "Cloud Systems",
        location: "Remote",
        salary: "$105k - $145k",
        jobType: "Full-time",
        category: "Software Engineer",
        description: "Manage and optimize our cloud infrastructure, automate deployment pipelines, and ensure system high availability and security.",
        requirements: ["3+ years of DevOps/SRE experience", "Solid background in AWS or GCP, and Kubernetes", "Strong scripting skills in Bash or Python"],
        responsibilities: ["Maintain and improve CI/CD build infrastructure", "Monitor system health, alerts, and security logs", "Respond to and resolve production incidents"],
        niceToHave: ["AWS Certified Solutions Architect certification"],
        skills: ["Docker", "AWS / GCP", "CI/CD", "Git / Version Control"],
        benefits: ["Flexible remote work", "Co-working space membership", "Mental health support"],
        workMode: "Remote",
        employmentLevel: "Senior Level",
        experience: "3+ years",
        education: "Degree in Computer Science or similar",
        status: "Active",
      }
    ];
    await Job.insertMany(dummyJobs);
    console.log("Seeded default public jobs successfully.");
  }
};

// Seed default courses if database is empty
const seedDefaultCourses = async () => {
  const count = await Course.countDocuments();
  if (count === 0) {
    const dummyCourses = [
      {
        title: "Full Stack Web Development",
        description: "Master modern web development from HTML/CSS to Node.js and React. Build real-world projects and learn system design.",
        provider: "SDTech Education",
        instructor: "John Smith",
        type: "Course",
        level: "Beginner",
        duration: "12 weeks",
        maxStudents: 100,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=80&w=800",
        enrolled: 1250,
        rating: 4.8,
        certificate: true,
        price: 299,
        originalPrice: 599,
        discount: 50,
        whatYoullLearn: ["Build responsive websites with React and Next.js", "Design databases using MongoDB and SQL", "Write robust backend REST APIs in Node.js"],
        requirements: ["No prior programming experience required", "A computer with internet access"],
        skills: ["React / Next.js", "HTML / CSS", "TypeScript", "Node.js / Express", "MongoDB"],
      },
      {
        title: "Data Science with Python",
        description: "Learn how to analyze datasets, build predictive models, and visualize data trends using Python, pandas, and machine learning libraries.",
        provider: "SDTech Data Academy",
        instructor: "Sarah Johnson",
        type: "Course",
        level: "Intermediate",
        duration: "10 weeks",
        maxStudents: 75,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=800",
        enrolled: 840,
        rating: 4.9,
        certificate: true,
        price: 349,
        originalPrice: 699,
        discount: 50,
        whatYoullLearn: ["Manipulate large tabular datasets with pandas", "Create interactive charts with Matplotlib and Seaborn", "Deploy machine learning models on AWS"],
        requirements: ["Basic understanding of programming logic", "Python fundamentals"],
        skills: ["Python", "SQL", "MongoDB"],
      },
      {
        title: "Digital Marketing Masterclass",
        description: "Accelerate your marketing career. Master SEO, social media marketing, Facebook Ads, Google Analytics, and conversion rate optimization.",
        provider: "SDTech Business School",
        instructor: "Mike Chen",
        type: "Course",
        level: "Beginner",
        duration: "8 weeks",
        maxStudents: 150,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=800",
        enrolled: 1820,
        rating: 4.7,
        certificate: true,
        price: 249,
        originalPrice: 499,
        discount: 50,
        whatYoullLearn: ["Optimize landing pages for sales conversion", "Increase website search ranking via SEO", "Run profitable social ad campaigns"],
        requirements: ["No marketing knowledge required"],
        skills: ["Presentations", "Word Processing", "Report Generation"],
      },
      {
        title: "UI/UX Design Fundamentals",
        description: "Learn user experience principles and user interface design. Master Figma, wireframing, prototyping, and usability feedback.",
        provider: "SDTech Design Lab",
        instructor: "Emily Davis",
        type: "Course",
        level: "Beginner",
        duration: "8 weeks",
        maxStudents: 80,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1586717799252-bd134ad00e26?w=500&auto=format&fit=crop&q=60",
        enrolled: 950,
        rating: 4.8,
        certificate: true,
        price: 279,
        originalPrice: 549,
        discount: 49,
        whatYoullLearn: ["Design mockups for web and mobile", "Build interactive mockups inside Figma", "Conduct proper user tests"],
        requirements: ["No design tools experience necessary"],
        skills: ["HTML / CSS", "Tailwind CSS", "React / Next.js"],
      },
      {
        title: "Machine Learning A-Z",
        description: "Deep dive into artificial intelligence. Cover regressions, classification, deep learning, NLP, and reinforcement learning algorithms.",
        provider: "SDTech AI Division",
        instructor: "David Kumar",
        type: "Course",
        level: "Advanced",
        duration: "14 weeks",
        maxStudents: 50,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1694903089438-bf28d4697d9a?w=500&auto=format&fit=crop&q=60",
        enrolled: 620,
        rating: 4.9,
        certificate: true,
        price: 399,
        originalPrice: 799,
        discount: 50,
        whatYoullLearn: ["Build Neural Networks using TensorFlow", "Implement clustering algorithms like K-Means", "Apply Natural Language Processing models"],
        requirements: ["Strong grasp of high school math", "Python experience"],
        skills: ["Python", "MongoDB", "SQL"],
      },
      {
        title: "Cloud Architecture AWS",
        description: "Become an AWS Certified Solutions Architect. Learn how to architect highly scalable, robust, and cost-efficient cloud infrastructures.",
        provider: "SDTech Cloud Academy",
        instructor: "Amanda Foster",
        type: "Course",
        level: "Intermediate",
        duration: "10 weeks",
        maxStudents: 100,
        status: "Active",
        thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800",
        enrolled: 540,
        rating: 4.8,
        certificate: true,
        price: 299,
        originalPrice: 599,
        discount: 50,
        whatYoullLearn: ["Design multi-region load balanced architectures", "Manage serverless resources using AWS Lambda", "Configure VPC network security"],
        requirements: ["Basic computer network knowledge"],
        skills: ["Docker", "AWS / GCP", "CI/CD"],
      }
    ];
    await Course.insertMany(dummyCourses);
    console.log("Seeded default public courses successfully.");
  }
};

// ─── GET /api/public/jobs ──────────────────────────────────────────────────────
export const getPublicJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    await seedDefaultJobs();
    
    const { search, category, jobType, page = "1", limit = "12" } = req.query as Record<string, string>;

    const filter: Record<string, any> = { status: "Active" };

    if (category) {
      filter.category = category;
    }
    if (jobType) {
      filter.jobType = jobType;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { skills: { $in: [new RegExp(search, "i")] } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      jobs: jobs.map(j => ({ ...j, _id: j._id.toString() })),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public jobs" });
  }
};

// ─── GET /api/public/jobs/:id ──────────────────────────────────────────────────
export const getPublicJobById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await Job.findOne({ _id: id, status: "Active" }).lean();
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found or is inactive" });
      return;
    }
    res.status(200).json({ success: true, job: { ...job, _id: job._id.toString() } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch job details" });
  }
};

// ─── GET /api/public/courses ───────────────────────────────────────────────────
export const getPublicCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    await seedDefaultCourses();

    const { search, type, level, page = "1", limit = "12" } = req.query as Record<string, string>;

    const filter: Record<string, any> = { status: "Active" };

    if (type) {
      filter.type = type;
    }
    if (level) {
      filter.level = level;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { instructor: { $regex: search, $options: "i" } },
        { skills: { $in: [new RegExp(search, "i")] } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [courses, total] = await Promise.all([
      Course.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
      Course.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      courses: courses.map(c => ({ ...c, _id: c._id.toString() })),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public courses" });
  }
};

// ─── GET /api/public/courses/:id ───────────────────────────────────────────────
export const getPublicCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const course = await Course.findOne({ _id: id, status: "Active" }).lean();
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found or is inactive" });
      return;
    }

    // Try to get syllabus/modules for this course as well to enrich public view
    const mongoose = require("mongoose");
    const CourseModule = require("../models/CourseModule").default;
    const CourseLesson = require("../models/CourseLesson").default;

    const modules = await CourseModule.find({ courseId: new mongoose.Types.ObjectId(id) }).sort({ order: 1 }).lean();
    const moduleIds = modules.map((m: any) => m._id);
    const lessons = await CourseLesson.find({ moduleId: { $in: moduleIds } }).sort({ order: 1 }).lean();

    const modulesWithLessons = modules.map((mod: any) => ({
      ...mod,
      _id: mod._id.toString(),
      courseId: mod.courseId.toString(),
      lessons: lessons
        .filter((l: any) => l.moduleId.toString() === mod._id.toString())
        .map((l: any) => ({ ...l, _id: l._id.toString(), moduleId: l.moduleId.toString() }))
    }));

    res.status(200).json({
      success: true,
      course: { ...course, _id: course._id.toString() },
      modules: modulesWithLessons,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch course details" });
  }
};

// ─── POST /api/public/contact ──────────────────────────────────────────────────
export const submitContactInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      res.status(400).json({ success: false, message: "Missing required contact inquiry fields" });
      return;
    }

    const inquiry = await ContactInquiry.create({
      name,
      email,
      phone: phone || "",
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Your message has been received! We will contact you shortly.",
      inquiry: {
        _id: inquiry._id.toString(),
        name: inquiry.name,
        email: inquiry.email,
        createdAt: inquiry.createdAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to submit contact inquiry" });
  }
};

// Seed default FAQs if database is empty
const seedDefaultFAQs = async () => {
  const count = await FAQ.countDocuments();
  if (count === 0) {
    const dummyFAQs = [
      // home
      { question: "How does CareerHub work?", answer: "CareerHub is an integrated platform that connects job seekers, employers, and learners. Job seekers can search and apply for jobs, employers can post positions and manage candidates, and everyone can access our learning platform to develop new skills.", section: "home", order: 1, status: "Active" },
      { question: "Is CareerHub free to use?", answer: "Yes! Job seekers can create profiles, search jobs, and apply for free. Employers have access to various pricing plans based on their hiring needs. Our learning platform offers both free and premium courses.", section: "home", order: 2, status: "Active" },
      { question: "How are companies verified?", answer: "We have a rigorous verification process that includes company registration checks, business license validation, and manual review by our team. Only verified companies can post jobs on our platform.", section: "home", order: 3, status: "Active" },
      { question: "What makes CareerHub different?", answer: "CareerHub is the only platform that combines job placement, employer recruitment tools, and professional learning in one ecosystem. This integration allows seamless career progression from learning new skills to landing your dream job.", section: "home", order: 4, status: "Active" },
      { question: "Are the certifications recognized by employers?", answer: "Yes! Our certificates are recognized by Fortune 500 companies and valued across industries. Many of our corporate partners actively recruit from our certified graduates.", section: "home", order: 5, status: "Active" },
      { question: "How quickly can I get hired?", answer: "While it varies by role and industry, our average user receives interview requests within 2 weeks and gets hired within 4-6 weeks of active job searching on our platform.", section: "home", order: 6, status: "Active" },
      // job-placement
      { question: "How much does it cost to use the job placement portal?", answer: "It's completely free for job seekers! You can create a profile, search jobs, apply to unlimited positions, and access all features at no cost. We believe everyone deserves access to great career opportunities.", section: "job-placement", order: 1, status: "Active" },
      { question: "How quickly can I expect to hear back from employers?", answer: "Most employers respond within 3-5 business days. However, our users typically receive their first interview invitation within 1 week of active job searching. You'll get real-time notifications in your dashboard.", section: "job-placement", order: 2, status: "Active" },
      { question: "Can I apply to jobs on mobile devices? ", answer: "Yes! Our platform is fully responsive and optimized for mobile. You can search jobs, submit applications, and track your progress from any device—desktop, tablet, or smartphone.", section: "job-placement", order: 3, status: "Active" },
      { question: "How does the one-click application work?", answer: "Once you complete your profile and upload your resume, you can apply to any job with a single click. Your saved information automatically fills in application forms, saving you hours of repetitive data entry.", section: "job-placement", order: 4, status: "Active" },
      { question: "Are the salary ranges accurate?", answer: "Yes! Salary information is provided directly by employers or calculated using market data from thousands of real job postings. We also offer a salary calculator tool for more detailed compensation insights.", section: "job-placement", order: 5, status: "Active" },
      { question: "How do I make my profile stand out?", answer: "Complete all profile sections, add a professional photo, upload a well-formatted resume, complete skill assessments, get endorsements, and keep your profile updated. Our system prioritizes complete profiles in search results.", section: "job-placement", order: 6, status: "Active" },
      { question: "Can I search for remote jobs specifically?", answer: "Absolutely! Use our advanced filters to search specifically for remote, hybrid, or on-site positions. You can also filter by time zone preferences and remote work policies.", section: "job-placement", order: 7, status: "Active" },
      { question: "What makes CareerHub different from other job boards?", answer: "We combine job search, application tracking, resume building, skill assessments, and career resources in one platform. Plus, our AI matching and one-click applications make job hunting significantly faster and easier.", section: "job-placement", order: 8, status: "Active" },
      // employer
      { question: "How much does it cost to post jobs on CareerHub?", answer: "Pricing starts at $99/month for our Starter plan with 5 active job posts. Our most popular Professional plan is $299/month with 20 active jobs and unlimited applications. Enterprise pricing is customized based on your needs. All plans include core ATS features.", section: "employer", order: 1, status: "Active" },
      { question: "How quickly can I start receiving applications?", answer: "You can post your first job within minutes of signing up. Most companies start receiving applications within 24 hours of posting. Our platform has 50,000+ active job seekers, so you'll get visibility immediately.", section: "employer", order: 2, status: "Active" },
      { question: "Can multiple team members access the account?", answer: "Yes! All plans support multiple users. The Starter plan includes 2 users, Professional includes 5 users, and Enterprise supports unlimited users. You can set different permission levels for each team member.", section: "employer", order: 3, status: "Active" },
      { question: "What's included in the Applicant Tracking System?", answer: "Our ATS includes candidate pipeline management, application tracking, resume parsing, advanced filtering, interview scheduling, team collaboration, candidate messaging, analytics, and automation tools. Professional and Enterprise plans include additional advanced features.", section: "employer", order: 4, status: "Active" },
      { question: "Do you offer a free trial?", answer: "Yes! We offer a 14-day free trial on all plans (no credit card required). You can post jobs, receive applications, and test all features before committing. Cancel anytime during the trial period.", section: "employer", order: 5, status: "Active" },
      { question: "How does the candidate quality compare to other platforms?", answer: "Our candidates are pre-screened and verified. We require complete profiles with verified email addresses. 85% of our candidates have 3+ years of experience, and 60% hold bachelor's degrees or higher. Quality is our top priority.", section: "employer", order: 6, status: "Active" },
      { question: "Can I integrate CareerHub with other tools?", answer: "Yes! Professional and Enterprise plans include integrations with popular tools like Google Calendar, Outlook, Slack, Microsoft Teams, LinkedIn, and more. Enterprise customers can access our full API for custom integrations.", section: "employer", order: 7, status: "Active" },
      { question: "What kind of support do you provide?", answer: "All plans include email support. Professional plans add priority email and chat support. Enterprise customers get a dedicated account manager, phone support, and SLA guarantees. We also offer onboarding assistance and training resources.", section: "employer", order: 8, status: "Active" },
      // skill-development
      { question: "How much do courses cost?", answer: "Course prices range from $99 to $399 depending on the depth and duration. We offer frequent discounts (up to 50% off), bundle deals, and a 30-day money-back guarantee on all courses. Many employers offer tuition reimbursement.", section: "skill-development", order: 1, status: "Active" },
      { question: "How long does it take to complete a course?", answer: "Most courses take 6-12 weeks if you dedicate 5-10 hours per week. However, all courses are self-paced with lifetime access, so you can learn as quickly or slowly as you prefer. There are no deadlines or time limits.", section: "skill-development", order: 2, status: "Active" },
      { question: "Are the certificates recognized by employers?", answer: "Yes! Our certificates are valued by Fortune 500 companies and thousands of employers worldwide. Each certificate includes a unique verification code that employers can use to validate authenticity. Many of our graduates get hired specifically because of our certifications.", section: "skill-development", order: 3, status: "Active" },
      { question: "Do I need prior experience or knowledge?", answer: "It depends on the course. We offer courses for all levels—complete beginners to advanced professionals. Each course listing clearly indicates the required skill level and prerequisites. Many beginner courses start from absolute zero.", section: "skill-development", order: 4, status: "Active" },
      { question: "What's included with course enrollment??", answer: "Every course includes HD video lessons, downloadable resources, hands-on projects, quizzes and assessments, a certificate upon completion, lifetime access to materials, instructor Q&A support, and access to our student community forums.", section: "skill-development", order: 5, status: "Active" },
      { question: "Can I access courses on mobile devices?", answer: "Absolutely! Our platform works on all devices—desktop, tablet, and smartphone. We also have native iOS and Android apps with offline viewing capabilities, so you can learn anywhere, even without internet.", section: "skill-development", order: 6, status: "Active" },
      { question: "What if I don't like a course after enrolling?", answer: "We offer a 30-day money-back guarantee on all courses. If you're not satisfied for any reason within the first 30 days, contact our support team for a full refund—no questions asked.", section: "skill-development", order: 7, status: "Active" }
    ];
    await FAQ.insertMany(dummyFAQs);
    console.log("Seeded default FAQs successfully.");
  }
};

// Seed default Testimonials if database is empty
const seedDefaultTestimonials = async () => {
  const count = await Testimonial.countDocuments();
  if (count === 0) {
    const dummyTestimonials = [
      // home
      {
        name: "Kyle Roberts DVM",
        role: "Customer Web Consultant",
        company: "Web Consultants",
        content: "Website design did exactly what you said it does. Just what I was looking for. Nice work on your website design.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1681165558258-dd4f98a35823?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTV8fHRlc3RpbW9uaWFsJTIwaW1hZ2VzfGVufDB8fDB8fHww",
        section: "home",
        order: 1,
        status: "Active"
      },
      {
        name: "Sophia Anderson",
        role: "Internal Implementation Officer",
        company: "Implementation Co",
        content: "I will let my mum know about this, she could really make use of software! Very easy to use. Since I invested in software I made over 100,000 dollars profits.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8dGVzdGltb25pYWwlMjBpbWFnZXMlMjB3b21lbnxlbnwwfHwwfHx8MA%3D%3D",
        section: "home",
        order: 2,
        status: "Active"
      },
      {
        name: "Stephen Brekke",
        role: "Legacy Integration Producer",
        company: "Integration Partners",
        content: "If you want real marketing that works and effective implementation - mobile app's got you covered.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1582989710213-96b0be274b95?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fHRlc3RpbW9uaWFsJTIwaW1hZ2VzfGVufDB8fDB8fHww",
        section: "home",
        order: 3,
        status: "Active"
      },
      // job-placement
      {
        name: "Sarah Mitchell",
        role: "Software Engineer",
        company: "TechCorp Solutions",
        content: "I found my dream job within 2 weeks of signing up! The one-click application feature saved me so much time. The platform is intuitive, and the job recommendations were spot-on.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 1,
        status: "Active"
      },
      {
        name: "David Chen",
        role: "Marketing Manager",
        company: "Growth Agency",
        content: "The job alerts feature is incredible! I got notified about a position that perfectly matched my skills within hours of it being posted. I applied immediately and got the job.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 2,
        status: "Active"
      },
      {
        name: "Emily Rodriguez",
        role: "Data Analyst",
        company: "Analytics Pro",
        content: "The application tracking dashboard is a game-changer. I could see exactly where each application stood, and the interview prep resources helped me ace every interview.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 3,
        status: "Active"
      },
      {
        name: "Michael Thompson",
        role: "UX Designer",
        company: "Creative Studios",
        content: "The resume builder is fantastic! I created a professional, ATS-optimized resume in minutes. It helped me get past automated filters and land interviews with top companies.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 4,
        status: "Active"
      },
      {
        name: "Jessica Lee",
        role: "Product Manager",
        company: "Innovation Labs",
        content: "CareerHub's direct messaging feature let me connect with hiring managers before even applying. That personal connection made all the difference in landing my dream role.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 5,
        status: "Active"
      },
      {
        name: "Alex Kumar",
        role: "DevOps Engineer",
        company: "Cloud Systems",
        content: "The skill assessments helped me stand out from other candidates. Having verified badges on my profile gave employers confidence in my abilities. Highly recommend!",
        rating: 5,
        image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=400&auto=format&fit=crop",
        section: "job-placement",
        order: 6,
        status: "Active"
      },
      // employer
      {
        name: "Michael Chen",
        role: "HR Director",
        company: "Innovation Labs Inc.",
        content: "We've hired 25 exceptional candidates through CareerHub this year. The quality of applicants is consistently high, and the ATS has streamlined our entire recruitment process. Time-to-hire reduced by 45%!",
        rating: 5,
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 1,
        status: "Active"
      },
      {
        name: "Jennifer Williams",
        role: "Talent Acquisition Manager",
        company: "TechCorp Solutions",
        content: "The analytics features are game-changing. We can track every metric that matters and make data-driven hiring decisions. The ROI has been incredible—we've saved over $50k in recruitment costs.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 2,
        status: "Active"
      },
      {
        name: "Robert Brown",
        role: "CEO",
        company: "Growth Partners",
        content: "Best recruitment platform we've ever used. The candidate quality is outstanding, and the platform is incredibly intuitive. Our entire hiring team loves it. We've scaled from 20 to 50 employees seamlessly.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 3,
        status: "Active"
      },
      {
        name: "Sarah Martinez",
        role: "Recruitment Lead",
        company: "Digital Ventures",
        content: "The AI-powered candidate matching saves us hours of manual screening. We now focus on interviewing the best candidates instead of sorting through hundreds of resumes. Highly recommend!",
        rating: 5,
        image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 4,
        status: "Active"
      },
      {
        name: "David Kim",
        role: "VP of Operations",
        company: "StartupXYZ",
        content: "We switched from a traditional recruiting agency to CareerHub and haven't looked back. The cost savings alone paid for itself in the first month. Plus, we have complete control over our hiring pipeline.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 5,
        status: "Active"
      },
      {
        name: "Amanda Foster",
        role: "Head of People",
        company: "Creative Studios",
        content: "The team collaboration features are fantastic. Our hiring managers, interviewers, and HR team can all work together seamlessly. The candidate experience is also top-notch.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
        section: "employer",
        order: 6,
        status: "Active"
      },
      // skill-development
      {
        name: "Emily Rodriguez",
        role: "Marketing Manager",
        company: "Digital Growth Agency",
        content: "The Digital Marketing Masterclass completely transformed my career. I went from a junior role to a management position with a 40% salary increase. The practical projects gave me real-world experience that impressed employers.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 1,
        status: "Active"
      },
      {
        name: "Alex Kumar",
        role: "Data Scientist",
        company: "Analytics Pro",
        content: "From zero coding knowledge to a data scientist role in 6 months! The Data Science program was comprehensive, practical, and perfectly paced. The mentorship and job placement support were invaluable.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 2,
        status: "Active"
      },
      {
        name: "Jessica Lee",
        role: "Full Stack Developer",
        company: "TechCorp Solutions",
        content: "The Full Stack Development course exceeded all expectations. The hands-on projects built my portfolio, and the career services helped me land multiple job offers. Best investment I've ever made!",
        rating: 5,
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 3,
        status: "Active"
      },
      {
        name: "Michael Thompson",
        role: "UX Designer",
        company: "Creative Studios",
        content: "I switched careers from teaching to UX design thanks to CareerHub. The UI/UX course was beginner-friendly yet comprehensive. I now work at my dream company doing what I love.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 4,
        status: "Active"
      },
      {
        name: "Sarah Martinez",
        role: "Cloud Architect",
        company: "Cloud Systems Inc.",
        content: "The AWS Cloud Architecture course was exactly what I needed to level up. The instructor's real-world experience and the hands-on labs made complex concepts easy to understand.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 5,
        status: "Active"
      },
      {
        name: "David Chen",
        role: "Product Manager",
        company: "Innovation Labs",
        content: "The Business & Management bundle gave me all the skills I needed for my PM role. The certificate on my LinkedIn helped me stand out, and I received 3 job offers within a month.",
        rating: 5,
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
        section: "skill-development",
        order: 6,
        status: "Active"
      }
    ];
    await Testimonial.insertMany(dummyTestimonials);
    console.log("Seeded default Testimonials successfully.");
  }
};

// Seed default Leadership if database is empty
const seedDefaultLeadership = async () => {
  const count = await Leadership.countDocuments();
  if (count === 0) {
    const dummyLeaders = [
      {
        name: "James Anderson",
        role: "CEO & Founder",
        bio: "15+ years in HR tech, passionate about connecting talent with opportunity",
        image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=400&auto=format&fit=crop",
        linkedin: "https://linkedin.com",
        twitter: "https://twitter.com",
        email: "james@careerhub.com",
        order: 1,
        status: "Active"
      },
      {
        name: "Maria Garcia",
        role: "Chief Technology Officer",
        bio: "Former tech lead at Fortune 500, building scalable platforms",
        image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop",
        linkedin: "https://linkedin.com",
        twitter: "https://twitter.com",
        email: "maria@careerhub.com",
        order: 2,
        status: "Active"
      },
      {
        name: "David Kim",
        role: "Head of Learning",
        bio: "EdTech veteran with a passion for democratizing education",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
        linkedin: "https://linkedin.com",
        twitter: "https://twitter.com",
        email: "david@careerhub.com",
        order: 3,
        status: "Active"
      },
      {
        name: "Sophie Turner",
        role: "VP of Partnerships",
        bio: "Building relationships with top companies to create opportunities",
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
        linkedin: "https://linkedin.com",
        twitter: "https://twitter.com",
        email: "sophie@careerhub.com",
        order: 4,
        status: "Active"
      }
    ];
    await Leadership.insertMany(dummyLeaders);
    console.log("Seeded default Leadership successfully.");
  }
};

// ─── GET /api/public/web-management/faqs ─────────────────────────────────────────
export const getPublicFAQs = async (req: Request, res: Response): Promise<void> => {
  try {
    await seedDefaultFAQs();
    const { section } = req.query;
    const filter: Record<string, any> = { status: "Active" };
    if (section) filter.section = section;
    const faqs = await FAQ.find(filter).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, faqs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public FAQs" });
  }
};

// ─── GET /api/public/web-management/testimonials ──────────────────────────────────
export const getPublicTestimonials = async (req: Request, res: Response): Promise<void> => {
  try {
    await seedDefaultTestimonials();
    const { section } = req.query;
    const filter: Record<string, any> = { status: "Active" };
    if (section) filter.section = section;
    const testimonials = await Testimonial.find(filter).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, testimonials });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public testimonials" });
  }
};

// ─── GET /api/public/web-management/leadership ────────────────────────────────────
export const getPublicLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    await seedDefaultLeadership();
    const leadership = await Leadership.find({ status: "Active" }).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, leadership });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public leadership" });
  }
};
