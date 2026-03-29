const express = require("express");
const router = express.Router();

const {
  createJob,
  getAllJobs,
  getJobById,
  getMyJobs,
  updateJob,
  deleteJob
} = require("../controllers/jobController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { createJobValidation } = require("../validations/jobValidation");

// All routes below require authentication
router.use(protect);

// GET /api/jobs/my-jobs — must come BEFORE /:id to avoid conflict
router.get("/my-jobs", authorize("client"), getMyJobs);

// POST /api/jobs — client only
router.post("/", authorize("client"), createJobValidation, createJob);

// GET /api/jobs — any logged-in user
router.get("/", getAllJobs);

// GET /api/jobs/:id — any logged-in user
router.get("/:id", getJobById);

// PUT /api/jobs/:id — client only (must own job)
router.put("/:id", authorize("client"), updateJob);

// DELETE /api/jobs/:id — client only (must own job)
router.delete("/:id", authorize("client"), deleteJob);

module.exports = router;
