const { validationResult } = require("express-validator");
const Job = require("../models/Job");
const Proposal = require("../models/Proposal");

// Helper: attach applicant counts to an array of job documents
const attachApplicantCounts = async (jobs) => {
  if (!jobs.length) return jobs;

  const jobIds = jobs.map((j) => j._id);

  // Single aggregation — counts proposals grouped by job
  const counts = await Proposal.aggregate([
    { $match: { job: { $in: jobIds } } },
    { $group: { _id: "$job", count: { $sum: 1 } } },
  ]);

  // Build a lookup map  { jobId: count }
  const countMap = {};
  counts.forEach((c) => {
    countMap[c._id.toString()] = c.count;
  });

  // Convert Mongoose documents to plain objects and attach count
  return jobs.map((job) => {
    const plain = job.toObject();
    plain.applicantCount = countMap[plain._id.toString()] || 0;
    return plain;
  });
};

// ─────────────────────────────────────────────
// @desc    Create a new job
// @route   POST /api/jobs
// @access  Private (Client only)
// ─────────────────────────────────────────────
const createJob = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const {
      title, description, detailedDescription, budget, deadline,
      category, experienceLevel, freelancersNeeded, workType,
      skillsRequired, referenceLink, contactPreference, personalDetails,
    } = req.body;

    const job = await Job.create({
      title,
      description,
      detailedDescription,
      budget,
      deadline: deadline || undefined,
      category,
      experienceLevel,
      freelancersNeeded,
      workType,
      skillsRequired: skillsRequired || [],
      referenceLink: referenceLink || undefined,
      contactPreference,
      personalDetails: personalDetails || undefined,
      client: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Job posted successfully",
      data: job,
    });
  } catch (error) {
    console.error("CreateJob Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get all jobs (with search and filters, includes applicant count)
// @route   GET /api/jobs?search=&category=&skills=
// @access  Private
// ─────────────────────────────────────────────
const getAllJobs = async (req, res) => {
  try {
    const { category, search, skills } = req.query;
    let query = {};

    if (category) {
      query.category = { $regex: category, $options: "i" };
    }

    // Search across title, description, AND skillsRequired (partial, case-insensitive)
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { skillsRequired: { $elemMatch: { $regex: search, $options: "i" } } },
      ];
    }

    if (skills) {
      const skillsArray = skills.split(",").map((s) => s.trim());
      const skillsRegexArray = skillsArray.map((s) => new RegExp(s, "i"));
      query.skillsRequired = { $in: skillsRegexArray };
    }

    const jobs = await Job.find(query)
      .populate("client", "name email")
      .select("-personalDetails")
      .sort({ createdAt: -1 });

    const jobsWithCounts = await attachApplicantCounts(jobs);

    res.status(200).json({
      success: true,
      count: jobsWithCounts.length,
      data: jobsWithCounts,
    });
  } catch (error) {
    console.error("GetAllJobs Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get single job by ID
// @route   GET /api/jobs/:id
// @access  Private
// ─────────────────────────────────────────────
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate("client", "name email");

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    const applicantCount = await Proposal.countDocuments({ job: job._id });
    const jobData = job.toObject();
    jobData.applicantCount = applicantCount;

    // Privacy logic for personalDetails
    const isOwner = job.client._id.toString() === req.user._id.toString();
    const acceptedProposal = await Proposal.findOne({
      job: job._id,
      freelancer: req.user._id,
      status: "Accepted",
    });

    if (!isOwner && !acceptedProposal) {
      delete jobData.personalDetails;
    }

    res.status(200).json({ success: true, data: jobData });
  } catch (error) {
    console.error("GetJobById Error:", error.message);
    if (error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Job not found" });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get jobs posted by the logged-in client (includes applicant count + unseen flag)
// @route   GET /api/jobs/my-jobs
// @access  Private (Client only)
// ─────────────────────────────────────────────
const getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ client: req.user._id }).sort({ createdAt: -1 });

    if (!jobs.length) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const jobIds = jobs.map((j) => j._id);

    // Single aggregation: count & unseen flag per job
    const stats = await Proposal.aggregate([
      { $match: { job: { $in: jobIds } } },
      {
        $group: {
          _id: "$job",
          count: { $sum: 1 },
          hasUnseen: { $max: { $cond: [{ $eq: ["$isSeen", false] }, 1, 0] } },
        },
      },
    ]);

    const statsMap = {};
    stats.forEach((s) => {
      statsMap[s._id.toString()] = { count: s.count, hasUnseen: s.hasUnseen === 1 };
    });

    const jobsWithStats = jobs.map((job) => {
      const plain = job.toObject();
      const stat = statsMap[plain._id.toString()];
      plain.applicantCount = stat ? stat.count : 0;
      plain.hasUnseenProposals = stat ? stat.hasUnseen : false;
      return plain;
    });

    res.status(200).json({
      success: true,
      count: jobsWithStats.length,
      data: jobsWithStats,
    });
  } catch (error) {
    console.error("GetMyJobs Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Update a job
// @route   PUT /api/jobs/:id
// @access  Private (Client only - owner)
// ─────────────────────────────────────────────
const updateJob = async (req, res) => {
  try {
    let job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    if (job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to update this job" });
    }

    job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: "Job updated successfully",
      data: job,
    });
  } catch (error) {
    console.error("UpdateJob Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Delete a job
// @route   DELETE /api/jobs/:id
// @access  Private (Client only - owner)
// ─────────────────────────────────────────────
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    if (job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to delete this job" });
    }

    await job.deleteOne();

    res.status(200).json({
      success: true,
      message: "Job deleted successfully",
      data: {},
    });
  } catch (error) {
    console.error("DeleteJob Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { createJob, getAllJobs, getJobById, getMyJobs, updateJob, deleteJob };
