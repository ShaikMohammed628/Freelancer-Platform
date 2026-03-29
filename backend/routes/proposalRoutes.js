const express = require("express");
const router = express.Router();

const {
  submitProposal,
  getMyProposals,
  getProposalsForJob,
  updateProposalStatus
} = require("../controllers/proposalController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { submitProposalValidation } = require("../validations/proposalValidation");

// All routes below require authentication
router.use(protect);

// POST /api/proposals — freelancer only
router.post("/", authorize("freelancer"), submitProposalValidation, submitProposal);

// GET /api/proposals/my-proposals — freelancer only
router.get("/my-proposals", authorize("freelancer"), getMyProposals);

// GET /api/proposals/job/:jobId — client only (must own the job)
router.get("/job/:jobId", authorize("client"), getProposalsForJob);

// PUT /api/proposals/:id/status — client only (must own the job)
router.put("/:id/status", authorize("client"), updateProposalStatus);

module.exports = router;
