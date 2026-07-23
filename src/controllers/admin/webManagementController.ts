import { Request, Response } from "express";
import FAQ from "../../models/FAQ";
import Testimonial from "../../models/Testimonial";
import Leadership from "../../models/Leadership";
import ContactInquiry from "../../models/ContactInquiry";
import Blog from "../../models/Blog";
import { uploadToR2 } from "../../utils/s3";

// ==========================================
// FAQ Admin CRUD
// ==========================================

export const getFAQs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { section, status } = req.query;
    const filter: Record<string, any> = {};

    if (section) filter.section = section;
    if (status) filter.status = status;

    const faqs = await FAQ.find(filter).sort({ section: 1, order: 1, createdAt: -1 });
    res.status(200).json({ success: true, faqs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch FAQs" });
  }
};

export const createFAQ = async (req: Request, res: Response): Promise<void> => {
  try {
    const { question, answer, section, order, status } = req.body;

    if (!question || !answer || !section) {
      res.status(400).json({ success: false, message: "Question, answer, and section are required fields" });
      return;
    }

    const faq = await FAQ.create({
      question,
      answer,
      section,
      order: order ? Number(order) : 0,
      status: status || "Active",
    });

    res.status(201).json({ success: true, message: "FAQ created successfully", faq });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to create FAQ" });
  }
};

export const updateFAQ = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { question, answer, section, order, status } = req.body;

    const faq = await FAQ.findById(id);
    if (!faq) {
      res.status(404).json({ success: false, message: "FAQ not found" });
      return;
    }

    if (question !== undefined) faq.question = question;
    if (answer !== undefined) faq.answer = answer;
    if (section !== undefined) faq.section = section;
    if (order !== undefined) faq.order = Number(order);
    if (status !== undefined) faq.status = status;

    await faq.save();
    res.status(200).json({ success: true, message: "FAQ updated successfully", faq });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to update FAQ" });
  }
};

export const deleteFAQ = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const faq = await FAQ.findByIdAndDelete(id);

    if (!faq) {
      res.status(404).json({ success: false, message: "FAQ not found" });
      return;
    }

    res.status(200).json({ success: true, message: "FAQ deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete FAQ" });
  }
};

// ==========================================
// Testimonial Admin CRUD
// ==========================================

export const getTestimonials = async (req: Request, res: Response): Promise<void> => {
  try {
    const { section, status } = req.query;
    const filter: Record<string, any> = {};

    if (section) filter.section = section;
    if (status) filter.status = status;

    const testimonials = await Testimonial.find(filter).sort({ section: 1, order: 1, createdAt: -1 });
    res.status(200).json({ success: true, testimonials });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch testimonials" });
  }
};

export const createTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, role, company, content, rating, section, order, status } = req.body;

    if (!name || !role || !company || !content || !section) {
      res.status(400).json({ success: false, message: "Name, role, company, content, and section are required fields" });
      return;
    }

    let imageUrl = "";
    if (req.file) {
      imageUrl = await uploadToR2(req.file, "testimonials");
    }

    const testimonial = await Testimonial.create({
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
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to create testimonial" });
  }
};

export const updateTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, company, content, rating, section, order, status } = req.body;

    const testimonial = await Testimonial.findById(id);
    if (!testimonial) {
      res.status(404).json({ success: false, message: "Testimonial not found" });
      return;
    }

    if (name !== undefined) testimonial.name = name;
    if (role !== undefined) testimonial.role = role;
    if (company !== undefined) testimonial.company = company;
    if (content !== undefined) testimonial.content = content;
    if (rating !== undefined) testimonial.rating = Number(rating);
    if (section !== undefined) testimonial.section = section;
    if (order !== undefined) testimonial.order = Number(order);
    if (status !== undefined) testimonial.status = status;

    if (req.file) {
      testimonial.image = await uploadToR2(req.file, "testimonials");
    }

    await testimonial.save();
    res.status(200).json({ success: true, message: "Testimonial updated successfully", testimonial });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to update testimonial" });
  }
};

export const deleteTestimonial = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const testimonial = await Testimonial.findByIdAndDelete(id);

    if (!testimonial) {
      res.status(404).json({ success: false, message: "Testimonial not found" });
      return;
    }

    res.status(200).json({ success: true, message: "Testimonial deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete testimonial" });
  }
};

// ==========================================
// Leadership Admin CRUD
// ==========================================

export const getLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const filter: Record<string, any> = {};
    if (status) filter.status = status;

    const leadership = await Leadership.find(filter).sort({ order: 1, createdAt: -1 });
    res.status(200).json({ success: true, leadership });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch leadership" });
  }
};

export const createLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, role, bio, linkedin, twitter, email, order, status } = req.body;

    if (!name || !role || !bio) {
      res.status(400).json({ success: false, message: "Name, role, and bio are required fields" });
      return;
    }

    let imageUrl = "";
    if (req.file) {
      imageUrl = await uploadToR2(req.file, "leadership");
    }

    const leader = await Leadership.create({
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
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to create leadership member" });
  }
};

export const updateLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, bio, linkedin, twitter, email, order, status } = req.body;

    const leader = await Leadership.findById(id);
    if (!leader) {
      res.status(404).json({ success: false, message: "Leadership member not found" });
      return;
    }

    if (name !== undefined) leader.name = name;
    if (role !== undefined) leader.role = role;
    if (bio !== undefined) leader.bio = bio;
    if (linkedin !== undefined) leader.linkedin = linkedin;
    if (twitter !== undefined) leader.twitter = twitter;
    if (email !== undefined) leader.email = email;
    if (order !== undefined) leader.order = Number(order);
    if (status !== undefined) leader.status = status;

    if (req.file) {
      leader.image = await uploadToR2(req.file, "leadership");
    }

    await leader.save();
    res.status(200).json({ success: true, message: "Leadership member updated successfully", leader });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to update leadership member" });
  }
};

export const deleteLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const leader = await Leadership.findByIdAndDelete(id);

    if (!leader) {
      res.status(404).json({ success: false, message: "Leadership member not found" });
      return;
    }

    res.status(200).json({ success: true, message: "Leadership member deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete leadership member" });
  }
};

// ==========================================
// Enquiry Admin
// ==========================================

export const getEnquiries = async (req: Request, res: Response): Promise<void> => {
  try {
    const enquiries = await ContactInquiry.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, enquiries });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch enquiries" });
  }
};

export const getEnquiryById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const enquiry = await ContactInquiry.findById(id);
    if (!enquiry) {
      res.status(404).json({ success: false, message: "Enquiry not found" });
      return;
    }
    res.status(200).json({ success: true, enquiry });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch enquiry" });
  }
};

export const markEnquiryAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const enquiry = await ContactInquiry.findByIdAndUpdate(
      id,
      { isRead: true },
      { new: true }
    );
    if (!enquiry) {
      res.status(404).json({ success: false, message: "Enquiry not found" });
      return;
    }
    res.status(200).json({ success: true, message: "Enquiry marked as read", enquiry });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to mark enquiry as read" });
  }
};

export const deleteEnquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const enquiry = await ContactInquiry.findByIdAndDelete(id);
    if (!enquiry) {
      res.status(404).json({ success: false, message: "Enquiry not found" });
      return;
    }
    res.status(200).json({ success: true, message: "Enquiry deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete enquiry" });
  }
};

// ==========================================
// Blog Admin CRUD
// ==========================================

export const getBlogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, blogs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch blogs" });
  }
};

export const createBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, slug, content, author, status } = req.body;

    if (!title || !content || !author) {
      res.status(400).json({ success: false, message: "Title, content, and author are required" });
      return;
    }

    let imageUrl = "";
    if (req.file) {
      imageUrl = await uploadToR2(req.file, "blogs");
    }

    const blog = await Blog.create({
      title,
      slug: slug || undefined, // Mongoose will generate if undefined
      content,
      author,
      image: imageUrl,
      status: status || "Draft",
    });

    res.status(201).json({ success: true, message: "Blog created successfully", blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to create blog" });
  }
};

export const updateBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, slug, content, author, status } = req.body;

    const blog = await Blog.findById(id);
    if (!blog) {
      res.status(404).json({ success: false, message: "Blog not found" });
      return;
    }

    if (title !== undefined) blog.title = title;
    if (slug !== undefined) blog.slug = slug;
    if (content !== undefined) blog.content = content;
    if (author !== undefined) blog.author = author;
    if (status !== undefined) blog.status = status;

    if (req.file) {
      blog.image = await uploadToR2(req.file, "blogs");
    }

    await blog.save();
    res.status(200).json({ success: true, message: "Blog updated successfully", blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to update blog" });
  }
};

export const deleteBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const blog = await Blog.findByIdAndDelete(id);

    if (!blog) {
      res.status(404).json({ success: false, message: "Blog not found" });
      return;
    }

    res.status(200).json({ success: true, message: "Blog deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to delete blog" });
  }
};
