import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import FAQ from "./src/models/FAQ";

const faqs = [
  // ─── HOME ───────────────────────────────────────────────────────────────────
  {
    section: "home",
    order: 1,
    question: "What is SDT Academy?",
    answer:
      "SDT Academy (SDTech Placement OPC Private Limited) is a comprehensive career development ecosystem that brings together job seekers, employers, and learners on a single integrated platform. We help professionals find jobs, companies hire top talent, and individuals upskill through expert-led courses and certifications.",
  },
  {
    section: "home",
    order: 2,
    question: "How many portals does SDT Academy offer?",
    answer:
      "SDT Academy offers three powerful portals: (1) Job Placement Portal – for job seekers to find and apply for verified opportunities; (2) Employer Portal – for companies and agencies to post jobs and manage candidates; and (3) Skill Development Portal – for learners to enroll in courses, take skill tests, and earn certificates.",
  },
  {
    section: "home",
    order: 3,
    question: "Who can use SDT Academy?",
    answer:
      "SDT Academy is designed for three types of users: Job Seekers who are looking for employment opportunities, Employers or Recruitment Agencies who want to hire skilled candidates, and Students or Working Professionals who want to upskill through our courses and workshops.",
  },
  {
    section: "home",
    order: 4,
    question: "Is it free to use SDT Academy?",
    answer:
      "Browsing job listings and exploring courses on SDT Academy is free. However, job seeker registration requires a one-time fee (payable via UPI), and courses/workshops have individual pricing. Employers can sign up and post jobs subject to the applicable plan.",
  },
  {
    section: "home",
    order: 5,
    question: "How do I get started on SDT Academy?",
    answer:
      "Getting started is simple. Click 'Sign In' on the navigation bar and choose your portal – Job Seeker, Employer, or Learner. New users can register directly from the portal login page. Job seekers complete an 8-step profile registration, employers set up a company profile, and students can browse and enroll in courses immediately.",
  },
  {
    section: "home",
    order: 6,
    question: "Is my personal data safe on SDT Academy?",
    answer:
      "Yes. SDT Academy uses industry-standard security practices including JWT-based authentication, encrypted passwords, and secure cloud storage for all documents. Your personal information, Aadhaar details, and uploaded documents are stored securely and are never shared with third parties without your consent.",
  },
  {
    section: "home",
    order: 7,
    question: "Does SDT Academy provide industry-recognised certifications?",
    answer:
      "Yes. After completing a course on the Skill Development portal, eligible learners receive an industry-recognised certificate from SDT Academy. Each certificate has a unique verification number that can be validated online at sdtacademy.com/verify-certificate.",
  },
  {
    section: "home",
    order: 8,
    question: "How can I contact SDT Academy for support?",
    answer:
      "You can reach us via the Contact Us page on the website, call us at +91-8871782308, or email director@sdtacademy.com. Our support team is available during business hours to assist with registration, payments, course access, and any other queries.",
  },

  // ─── JOB PLACEMENT ──────────────────────────────────────────────────────────
  {
    section: "job-placement",
    order: 1,
    question: "How do I register as a job seeker on SDT Academy?",
    answer:
      "Job seeker registration is an 8-step process: (1) Personal details and Aadhaar upload, (2) Payment of the registration fee via UPI, (3) Education details (High School, Intermediate, Diploma, etc.), (4) Work experience, (5) Job category preferences and expected salary, (6) Skills and languages, (7) Document uploads (resume, photo, signature, certificates), and (8) Final review and submission. You will receive OTP verification for both your phone and email during registration.",
  },
  {
    section: "job-placement",
    order: 2,
    question: "Why is there a registration fee for job seekers?",
    answer:
      "The one-time registration fee allows SDT Academy to maintain a database of verified, serious candidates, which improves the quality of our talent pool for employers. This fee covers profile verification, document management, and access to all job opportunities on the platform. Payment is made via UPI and must be accompanied by the UTR number and payment receipt.",
  },
  {
    section: "job-placement",
    order: 3,
    question: "What documents do I need to complete my job seeker registration?",
    answer:
      "You will need: (1) Aadhaar card (for identity verification), (2) Academic certificates – High School, Intermediate, and any higher education documents, (3) A professional resume (PDF), (4) A recent passport-size photo, (5) Your signature, (6) Experience certificates if you have prior work experience. All documents are securely uploaded to the platform.",
  },
  {
    section: "job-placement",
    order: 4,
    question: "How do I verify my phone number during registration?",
    answer:
      "During the personal details step of registration, you will be prompted to enter your mobile number. An OTP (One Time Password) will be sent to that number via SMS. Enter the OTP on the platform to complete phone verification. Similarly, your email address is verified through an email OTP before completing the registration.",
  },
  {
    section: "job-placement",
    order: 5,
    question: "Can freshers apply for jobs on SDT Academy?",
    answer:
      "Absolutely. SDT Academy supports both fresher and experienced candidates. Jobs on the platform indicate the minimum and maximum years of experience required. Jobs with 0 years of experience are specifically open to freshers. You can filter job listings by experience level to find the most relevant opportunities.",
  },
  {
    section: "job-placement",
    order: 6,
    question: "How do I apply for a job?",
    answer:
      "Once your registration is complete and your profile is active, browse jobs from the Jobs page. Use filters such as category, location, job type, work mode, and salary range to narrow down listings. Click on any job to view its full details, then click 'Apply Now'. Your saved profile details (resume, skills, experience) are submitted automatically with your application.",
  },
  {
    section: "job-placement",
    order: 7,
    question: "Can I apply for multiple jobs at the same time?",
    answer:
      "Yes. There is no limit on the number of jobs you can apply for. Your application dashboard lets you track all submitted applications and their current status (Pending, Shortlisted, Interview Scheduled, Rejected, Hired) in real time, depending on your qualification and verified skills. The data supported by AI will match your background with job requirement, responsibilities.",
  },
  {
    section: "job-placement",
    order: 8,
    question: "How do I update my profile after registration is complete?",
    answer:
      "After completing registration, log in to your Job Seeker Dashboard and navigate to 'My Profile'. You can update your personal details, work experience, skills, languages, expected salary, notice period, and re-upload documents from the respective profile tabs at any time.",
  },
  {
    section: "job-placement",
    order: 9,
    question: "What job types and work modes are available on SDT Academy?",
    answer:
      "SDT Academy lists jobs across multiple professional categories and types including Full-time, Part-time, Contract, Internship, Freelance, and Remote positions. Work modes available are On-site, Remote, and Hybrid. You can filter by these options on the Jobs page to find opportunities that match your preferences. Depending on the job category, your profile will be visible for the employers from vide range from Government sector, Private sector, corporate houses, teaching and non-teaching hospitals and multinational companies, contract hiring agencies or persons for home care, to name a few.",
  },
  {
    section: "job-placement",
    order: 10,
    question: "How long does it take to hear back after applying for a job?",
    answer:
      "Response times vary by employer. Our platform target is an average response time of 24 hours. Once an employer reviews your application, you will receive a notification within the platform. We recommend keeping your profile complete and up-to-date to increase the chances of a faster response.",
  },

  // ─── EMPLOYER ───────────────────────────────────────────────────────────────
  {
    section: "employer",
    order: 1,
    question: "How do I post a job on SDT Academy?",
    answer:
      "Sign in to your Employer account and navigate to 'Job Postings' in the dashboard. Click 'Post a New Job' and fill in the job details including title, description, required skills, experience range, location, salary, job type, and work mode. Submit the posting for admin review. Once approved, your job will be visible to all registered job seekers.",
  },
  {
    section: "employer",
    order: 2,
    question: "Does my job posting require admin approval before going live?",
    answer:
      "By default, all job postings are reviewed by the SDT Academy admin team before they go live. This ensures quality and accuracy of listings. Agencies with the 'Direct Job Post' permission granted by the admin can publish jobs immediately without waiting for approval.",
  },
  {
    section: "employer",
    order: 3,
    question: "What types of jobs can I post?",
    answer:
      "You can post jobs of the following types: Full-time, Part-time, Contract, Internship, Freelance, and Remote. Each posting can specify work mode (On-site, Remote, or Hybrid), employment level, experience requirements (minimum and maximum years), education qualification, and salary range.",
  },
  {
    section: "employer",
    order: 4,
    question: "How do I manage applications received for my job postings?",
    answer:
      "In your Employer Dashboard, go to any active job posting and click 'View Applications'. You will see a list of all applicants with their profiles, resumes, skills, and experience. You can update each application's status to Pending, Shortlisted, Interview Scheduled, Rejected, or Hired, and candidates are notified of status changes.",
  },
  {
    section: "employer",
    order: 5,
    question: "Can I filter and search through candidate applications?",
    answer:
      "Yes. SDT Academy's applicant tracking system allows you to filter candidates by skills, experience level, education, location, social category, and more. You can sort applications by date or relevance to quickly identify the best-fit candidates for your open positions.",
  },
  {
    section: "employer",
    order: 6,
    question: "How do I close or deactivate a job posting?",
    answer:
      "From your Job Postings list in the Employer Dashboard, select the job you wish to close and update its status to 'Closed'. Closed jobs are removed from public listing but remain in your dashboard for records and analytics. You can also set a job to 'Draft' if you want to pause it temporarily.",
  },
  {
    section: "employer",
    order: 7,
    question: "Can I post internship opportunities on SDT Academy?",
    answer:
      "Yes. SDT Academy has a dedicated Internships module in addition to the standard job posting feature. You can post internship listings that are separately managed under the Internships section. Students and job seekers can apply for these internships through the platform.",
  },
  {
    section: "employer",
    order: 8,
    question: "Are the candidates on SDT Academy verified?",
    answer:
      "Yes. All job seekers on SDT Academy go through a multi-step verified registration process that includes Aadhaar verification, phone OTP, email OTP, payment confirmation, and document upload (resume, certificates, photo). Candidates who have completed skill development courses and received certification badges are additionally marked as upskilled and certified.",
  },
  {
    section: "employer",
    order: 9,
    question: "How do I track my hiring performance and analytics?",
    answer:
      "Your Employer Dashboard includes hiring analytics that show the total number of jobs posted, total applications received, and current status breakdown (pending, shortlisted, hired, rejected) for each posting. These insights help you optimise your job descriptions and hiring process.",
  },
  {
    section: "employer",
    order: 10,
    question: "How do I update my company profile on SDT Academy?",
    answer:
      "Log in to your Employer account and go to 'Profile' in the dashboard. You can update your company name, logo, website, description, industry, and contact details. A complete and professional company profile increases candidate trust and improves the quality of applications you receive.",
  },

  // ─── SKILL DEVELOPMENT ──────────────────────────────────────────────────────
  {
    section: "skill-development",
    order: 1,
    question: "What types of learning programmes are available on SDT Academy?",
    answer:
      "SDT Academy offers two types of learning programmes: (1) Courses – self-paced, structured learning programmes with video content, modules, and lessons organised into a curriculum; and (2) Workshops – time-bound, intensive sessions focused on practical skill development. Both types offer certificates upon successful completion.",
  },
  {
    section: "skill-development",
    order: 2,
    question: "How do I enroll in a course or workshop?",
    answer:
      "Browse available courses on the Courses page. Click on any course to view its details including curriculum, instructor, level, duration, and pricing. Click 'Enroll' and proceed to checkout. After successful payment, the course will appear in your 'My Learning' dashboard and you can start immediately.",
  },
  {
    section: "skill-development",
    order: 3,
    question: "How do I make payment for a course?",
    answer:
      "Course payments are processed securely through the platform. After clicking 'Enroll', you will be taken to the checkout page where you can complete payment via the available payment methods (UPI/online transfer). Once the payment is confirmed, you will receive a confirmation and gain immediate access to the course content.",
  },
  {
    section: "skill-development",
    order: 4,
    question: "Are courses on SDT Academy self-paced?",
    answer:
      "Yes, Courses on SDT Academy are self-paced, allowing you to learn at your own convenience — anytime and anywhere. Workshops, however, may have scheduled live sessions or deadlines. The course page will clearly mention whether the programme is self-paced or has a fixed schedule.",
  },
  {
    section: "skill-development",
    order: 5,
    question: "Do I receive a certificate after completing a course?",
    answer:
      "Yes, upon successfully completing a course and any associated assessments, SDT Academy issues a digital certificate that is linked to your profile. Each certificate has a unique certificate number that can be independently verified by employers on our certificate verification page (sdtacademy.com/verify-certificate).",
  },
  {
    section: "skill-development",
    order: 6,
    question: "How can employers or others verify my SDT Academy certificate?",
    answer:
      "Every SDT Academy certificate has a unique verification number. Anyone — including employers — can go to sdtacademy.com/verify-certificate, enter the certificate number, and instantly view the certificate details including the learner's name, course name, completion date, and issuing authority.",
  },
  {
    section: "skill-development",
    order: 7,
    question: "What are skill assessment tests and how do they work?",
    answer:
      "Skill assessment tests are online tests assigned by the SDT Academy team to evaluate your proficiency in specific skills. Once assigned, the test will appear in your 'Assigned Tests' section in your Student Dashboard. You can attempt the test online, and your results will be reviewed. Passing earns you a skill badge displayed on your profile.",
  },
  {
    section: "skill-development",
    order: 8,
    question: "Can I request a re-take if I fail a skill test?",
    answer:
      "Yes. If you are not satisfied with your skill test result, you can submit a re-take request from your Student Dashboard under 'Assigned Tests'. The SDT Academy admin team will review your request and, if approved, allow you to attempt the test again.",
  },
  {
    section: "skill-development",
    order: 9,
    question: "How do I access course content after enrolling?",
    answer:
      "After enrolling, log in to your Student account and go to 'My Learning' in the dashboard. Click on any enrolled course to enter the learning interface. You can navigate through modules and lessons, track your progress with completion percentages, and resume from where you left off.",
  },
  {
    section: "skill-development",
    order: 10,
    question: "Are there discounts available on courses?",
    answer:
      "Yes. SDT Academy frequently offers discounted pricing on courses. When a discount is active, the course page will show the original price crossed out along with the discounted price and the validity period of the offer. Enroll before the offer expires to avail the discounted rate.",
  },
  {
    section: "skill-development",
    order: 11,
    question: "What skill levels are the courses available at?",
    answer:
      "Courses on SDT Academy are available at three levels: Beginner (for those new to the subject), Intermediate (for learners with some foundational knowledge), and Advanced (for professionals looking to deepen expertise). Each course page clearly states the level, so you can choose the programme that best matches your current knowledge.",
  },
  {
    section: "skill-development",
    order: 12,
    question: "Does completing a course on SDT Academy improve my job prospects?",
    answer:
      "Yes. SDT Academy certificates are recognised by employers registered on the platform. Job seekers who complete skill development courses and earn certification badges have their profiles highlighted to employers. This demonstrates that your skills have been formally assessed and you are job-ready, increasing your chances of being shortlisted.",
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI as string);
  console.log("Connected to MongoDB");

  // Remove existing FAQs so we start fresh
  const deleted = await FAQ.deleteMany({});
  console.log(`Removed ${deleted.deletedCount} existing FAQ(s)`);

  const inserted = await FAQ.insertMany(faqs);
  console.log(`Inserted ${inserted.length} FAQ(s) successfully`);

  const summary: Record<string, number> = {};
  for (const f of inserted) {
    summary[f.section] = (summary[f.section] || 0) + 1;
  }
  console.log("Summary by section:", summary);

  await mongoose.disconnect();
  console.log("Done.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
