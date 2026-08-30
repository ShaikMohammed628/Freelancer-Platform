const { validationResult } = require("express-validator");
const Proposal = require("../models/Proposal");
const Job = require("../models/Job");
const { sendProposalEmail } = require("../utils/emailService");
const { createNotification } = require("./notificationController");

// ─────────────────────────────────────────────
// @desc    Submit a proposal for a job
// @route   POST /api/proposals
// @access  Private (Freelancer only)
// ─────────────────────────────────────────────
const submitProposal = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { job, bidAmount, coverLetter, estimatedDelivery, portfolioReference } = req.body;

    const existingJob = await Job.findById(job);
    if (!existingJob) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    const existingProposal = await Proposal.findOne({
      job,
      freelancer: req.user._id,
    });

    if (existingProposal) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted a proposal for this job",
      });
    }

    const proposal = await Proposal.create({
      job,
      freelancer: req.user._id,
      bidAmount,
      coverLetter,
      estimatedDelivery,
      portfolioReference: portfolioReference || undefined,
    });

    // Send confirmation email asynchronously
    sendProposalEmail(
      req.user.email,
      req.user.name,
      existingJob.title,
      bidAmount
    );

    // Create in-app notification for the client
    await createNotification({
      recipient: existingJob.client,
      recipientModel: 'Client',
      sender: req.user._id,
      senderModel: 'Freelancer',
      type: 'proposal',
      content: `New proposal received for your job: "${existingJob.title}"`,
      relatedId: existingJob._id // Point to the job so the client can click and view it
    });

    res.status(201).json({
      success: true,
      message: "Proposal submitted successfully",
      data: proposal,
    });
  } catch (error) {
    console.error("SubmitProposal Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get proposals submitted by the logged-in freelancer
// @route   GET /api/proposals/my-proposals
// @access  Private (Freelancer only)
// ─────────────────────────────────────────────
const getMyProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find({ freelancer: req.user._id })
      .populate("job", "title description budget personalDetails")
      .sort({ createdAt: -1 });

    // Privacy logic: remove job.personalDetails if proposal is not Accepted
    const processedProposals = proposals.map((prop) => {
      const p = prop.toObject();
      if (p.status !== "Accepted" && p.job) {
        delete p.job.personalDetails;
      }
      return p;
    });

    res.status(200).json({
      success: true,
      count: processedProposals.length,
      data: processedProposals,
    });
  } catch (error) {
    console.error("GetMyProposals Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get proposals for a specific job AND mark them all as seen
// @route   GET /api/proposals/job/:jobId
// @access  Private (Client only — must own the job)
// ─────────────────────────────────────────────
const getProposalsForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    if (job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view proposals for this job",
      });
    }

    // Mark all unseen proposals for this job as seen in one efficient updateMany
    await Proposal.updateMany(
      { job: req.params.jobId, isSeen: false },
      { $set: { isSeen: true } }
    );

    const proposals = await Proposal.find({ job: req.params.jobId })
      .populate("freelancer", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: proposals.length,
      data: proposals,
    });
  } catch (error) {
    console.error("GetProposalsForJob Error:", error.message);
    if (error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Job not found" });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Update proposal status (Accept/Reject)
// @route   PUT /api/proposals/:id/status
// @access  Private (Client only - must own the job)
// ─────────────────────────────────────────────
const updateProposalStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status. Must be Accepted or Rejected." });
    }

    const proposal = await Proposal.findById(req.params.id).populate("job");

    if (!proposal) {
      return res.status(404).json({ success: false, message: "Proposal not found" });
    }

    if (proposal.job.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to update this proposal" });
    }

    proposal.status = status;
    await proposal.save();

    // Notify the freelancer of the decision
    await createNotification({
      recipient: proposal.freelancer,
      recipientModel: 'Freelancer',
      sender: req.user._id,
      senderModel: 'Client',
      type: 'job_update',
      content: `Your proposal for "${proposal.job.title}" has been ${status.toLowerCase()}.`,
      relatedId: proposal.job._id
    });

    res.status(200).json({
      success: true,
      message: `Proposal ${status.toLowerCase()} successfully`,
      data: proposal,
    });
  } catch (error) {
    console.error("UpdateProposalStatus Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { submitProposal, getMyProposals, getProposalsForJob, updateProposalStatus };
