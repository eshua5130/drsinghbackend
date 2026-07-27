"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBlog = exports.updateBlog = exports.createBlog = exports.getBlogs = exports.deleteEnquiry = exports.markEnquiryAsRead = exports.getEnquiryById = exports.getEnquiries = exports.deleteLeadership = exports.updateLeadership = exports.createLeadership = exports.getLeadership = exports.deleteTestimonial = exports.updateTestimonial = exports.createTestimonial = exports.getTestimonials = exports.deleteFAQ = exports.updateFAQ = exports.createFAQ = exports.getFAQs = void 0;
const FAQ_1 = __importDefault(require("../../models/FAQ"));
const Testimonial_1 = __importDefault(require("../../models/Testimonial"));
const Leadership_1 = __importDefault(require("../../models/Leadership"));
const ContactInquiry_1 = __importDefault(require("../../models/ContactInquiry"));
const Blog_1 = __importDefault(require("../../models/Blog"));
const s3_1 = require("../../utils/s3");
// ==========================================
// FAQ Admin CRUD
// ==========================================
const getFAQs = async (req, res) => {
    try {
        const { section, status } = req.query;
        const filter = {};
        if (section)
            filter.section = section;
        if (status)
            filter.status = status;
        const faqs = await FAQ_1.default.find(filter).sort({ section: 1, order: 1, createdAt: -1 });
        res.status(200).json({ success: true, faqs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch FAQs" });
    }
};
exports.getFAQs = getFAQs;
const createFAQ = async (req, res) => {
    try {
        const { question, answer, section, order, status } = req.body;
        if (!question || !answer || !section) {
            res.status(400).json({ success: false, message: "Question, answer, and section are required fields" });
            return;
        }
        const faq = await FAQ_1.default.create({
            question,
            answer,
            section,
            order: order ? Number(order) : 0,
            status: status || "Active",
        });
        res.status(201).json({ success: true, message: "FAQ created successfully", faq });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to create FAQ" });
    }
};
exports.createFAQ = createFAQ;
const updateFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        const { question, answer, section, order, status } = req.body;
        const faq = await FAQ_1.default.findById(id);
        if (!faq) {
            res.status(404).json({ success: false, message: "FAQ not found" });
            return;
        }
        if (question !== undefined)
            faq.question = question;
        if (answer !== undefined)
            faq.answer = answer;
        if (section !== undefined)
            faq.section = section;
        if (order !== undefined)
            faq.order = Number(order);
        if (status !== undefined)
            faq.status = status;
        await faq.save();
        res.status(200).json({ success: true, message: "FAQ updated successfully", faq });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to update FAQ" });
    }
};
exports.updateFAQ = updateFAQ;
const deleteFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        const faq = await FAQ_1.default.findByIdAndDelete(id);
        if (!faq) {
            res.status(404).json({ success: false, message: "FAQ not found" });
            return;
        }
        res.status(200).json({ success: true, message: "FAQ deleted successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to delete FAQ" });
    }
};
exports.deleteFAQ = deleteFAQ;
// ==========================================
// Testimonial Admin CRUD
// ==========================================
const getTestimonials = async (req, res) => {
    try {
        const { section, status } = req.query;
        const filter = {};
        if (section)
            filter.section = section;
        if (status)
            filter.status = status;
        const testimonials = await Testimonial_1.default.find(filter).sort({ section: 1, order: 1, createdAt: -1 });
        res.status(200).json({ success: true, testimonials });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch testimonials" });
    }
};
exports.getTestimonials = getTestimonials;
const createTestimonial = async (req, res) => {
    try {
        const { name, role, company, content, rating, section, order, status } = req.body;
        if (!name || !role || !company || !content || !section) {
            res.status(400).json({ success: false, message: "Name, role, company, content, and section are required fields" });
            return;
        }
        let imageUrl = "";
        if (req.file) {
            imageUrl = await (0, s3_1.uploadToR2)(req.file, "testimonials");
        }
        const testimonial = await Testimonial_1.default.create({
            name,
            role,
            company,
            content,
            rating: rating ? Number(rating) : 5,
            image: imageUrl,
            section,
            order: order ? Number(order) : 0,
            status: status || "Active",
        });
        res.status(201).json({ success: true, message: "Testimonial created successfully", testimonial });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to create testimonial" });
    }
};
exports.createTestimonial = createTestimonial;
const updateTestimonial = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, role, company, content, rating, section, order, status } = req.body;
        const testimonial = await Testimonial_1.default.findById(id);
        if (!testimonial) {
            res.status(404).json({ success: false, message: "Testimonial not found" });
            return;
        }
        if (name !== undefined)
            testimonial.name = name;
        if (role !== undefined)
            testimonial.role = role;
        if (company !== undefined)
            testimonial.company = company;
        if (content !== undefined)
            testimonial.content = content;
        if (rating !== undefined)
            testimonial.rating = Number(rating);
        if (section !== undefined)
            testimonial.section = section;
        if (order !== undefined)
            testimonial.order = Number(order);
        if (status !== undefined)
            testimonial.status = status;
        if (req.file) {
            testimonial.image = await (0, s3_1.uploadToR2)(req.file, "testimonials");
        }
        await testimonial.save();
        res.status(200).json({ success: true, message: "Testimonial updated successfully", testimonial });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to update testimonial" });
    }
};
exports.updateTestimonial = updateTestimonial;
const deleteTestimonial = async (req, res) => {
    try {
        const { id } = req.params;
        const testimonial = await Testimonial_1.default.findByIdAndDelete(id);
        if (!testimonial) {
            res.status(404).json({ success: false, message: "Testimonial not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Testimonial deleted successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to delete testimonial" });
    }
};
exports.deleteTestimonial = deleteTestimonial;
// ==========================================
// Leadership Admin CRUD
// ==========================================
const getLeadership = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = {};
        if (status)
            filter.status = status;
        const leadership = await Leadership_1.default.find(filter).sort({ order: 1, createdAt: -1 });
        res.status(200).json({ success: true, leadership });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch leadership" });
    }
};
exports.getLeadership = getLeadership;
const createLeadership = async (req, res) => {
    try {
        const { name, role, bio, linkedin, twitter, email, order, status } = req.body;
        if (!name || !role || !bio) {
            res.status(400).json({ success: false, message: "Name, role, and bio are required fields" });
            return;
        }
        let imageUrl = "";
        if (req.file) {
            imageUrl = await (0, s3_1.uploadToR2)(req.file, "leadership");
        }
        const leader = await Leadership_1.default.create({
            name,
            role,
            bio,
            linkedin: linkedin || "",
            twitter: twitter || "",
            email: email || "",
            image: imageUrl,
            order: order ? Number(order) : 0,
            status: status || "Active",
        });
        res.status(201).json({ success: true, message: "Leadership member created successfully", leader });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to create leadership member" });
    }
};
exports.createLeadership = createLeadership;
const updateLeadership = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, role, bio, linkedin, twitter, email, order, status } = req.body;
        const leader = await Leadership_1.default.findById(id);
        if (!leader) {
            res.status(404).json({ success: false, message: "Leadership member not found" });
            return;
        }
        if (name !== undefined)
            leader.name = name;
        if (role !== undefined)
            leader.role = role;
        if (bio !== undefined)
            leader.bio = bio;
        if (linkedin !== undefined)
            leader.linkedin = linkedin;
        if (twitter !== undefined)
            leader.twitter = twitter;
        if (email !== undefined)
            leader.email = email;
        if (order !== undefined)
            leader.order = Number(order);
        if (status !== undefined)
            leader.status = status;
        if (req.file) {
            leader.image = await (0, s3_1.uploadToR2)(req.file, "leadership");
        }
        await leader.save();
        res.status(200).json({ success: true, message: "Leadership member updated successfully", leader });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to update leadership member" });
    }
};
exports.updateLeadership = updateLeadership;
const deleteLeadership = async (req, res) => {
    try {
        const { id } = req.params;
        const leader = await Leadership_1.default.findByIdAndDelete(id);
        if (!leader) {
            res.status(404).json({ success: false, message: "Leadership member not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Leadership member deleted successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to delete leadership member" });
    }
};
exports.deleteLeadership = deleteLeadership;
// ==========================================
// Enquiry Admin
// ==========================================
const getEnquiries = async (req, res) => {
    try {
        const enquiries = await ContactInquiry_1.default.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, enquiries });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch enquiries" });
    }
};
exports.getEnquiries = getEnquiries;
const getEnquiryById = async (req, res) => {
    try {
        const { id } = req.params;
        const enquiry = await ContactInquiry_1.default.findById(id);
        if (!enquiry) {
            res.status(404).json({ success: false, message: "Enquiry not found" });
            return;
        }
        res.status(200).json({ success: true, enquiry });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch enquiry" });
    }
};
exports.getEnquiryById = getEnquiryById;
const markEnquiryAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const enquiry = await ContactInquiry_1.default.findByIdAndUpdate(id, { isRead: true }, { new: true });
        if (!enquiry) {
            res.status(404).json({ success: false, message: "Enquiry not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Enquiry marked as read", enquiry });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to mark enquiry as read" });
    }
};
exports.markEnquiryAsRead = markEnquiryAsRead;
const deleteEnquiry = async (req, res) => {
    try {
        const { id } = req.params;
        const enquiry = await ContactInquiry_1.default.findByIdAndDelete(id);
        if (!enquiry) {
            res.status(404).json({ success: false, message: "Enquiry not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Enquiry deleted successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to delete enquiry" });
    }
};
exports.deleteEnquiry = deleteEnquiry;
// ==========================================
// Blog Admin CRUD
// ==========================================
const getBlogs = async (req, res) => {
    try {
        const blogs = await Blog_1.default.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, blogs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch blogs" });
    }
};
exports.getBlogs = getBlogs;
const createBlog = async (req, res) => {
    try {
        const { title, slug, content, author, status } = req.body;
        if (!title || !content || !author) {
            res.status(400).json({ success: false, message: "Title, content, and author are required" });
            return;
        }
        let imageUrl = "";
        if (req.file) {
            imageUrl = await (0, s3_1.uploadToR2)(req.file, "blogs");
        }
        const blog = await Blog_1.default.create({
            title,
            slug: slug || undefined, // Mongoose will generate if undefined
            content,
            author,
            image: imageUrl,
            status: status || "Draft",
        });
        res.status(201).json({ success: true, message: "Blog created successfully", blog });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to create blog" });
    }
};
exports.createBlog = createBlog;
const updateBlog = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, slug, content, author, status } = req.body;
        const blog = await Blog_1.default.findById(id);
        if (!blog) {
            res.status(404).json({ success: false, message: "Blog not found" });
            return;
        }
        if (title !== undefined)
            blog.title = title;
        if (slug !== undefined)
            blog.slug = slug;
        if (content !== undefined)
            blog.content = content;
        if (author !== undefined)
            blog.author = author;
        if (status !== undefined)
            blog.status = status;
        if (req.file) {
            blog.image = await (0, s3_1.uploadToR2)(req.file, "blogs");
        }
        await blog.save();
        res.status(200).json({ success: true, message: "Blog updated successfully", blog });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to update blog" });
    }
};
exports.updateBlog = updateBlog;
const deleteBlog = async (req, res) => {
    try {
        const { id } = req.params;
        const blog = await Blog_1.default.findByIdAndDelete(id);
        if (!blog) {
            res.status(404).json({ success: false, message: "Blog not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Blog deleted successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to delete blog" });
    }
};
exports.deleteBlog = deleteBlog;
//# sourceMappingURL=webManagementController.js.map