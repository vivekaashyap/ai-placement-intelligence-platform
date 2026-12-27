const express = require("express");
const protect = require("../middleware/authMiddleware");
const generateQuestions = require("../services/interviewCoach");

const studentOnly = require("../middleware/studentOnly");
const aiLimiter = require("../middleware/aiLimiter");

const { withFallback, offlineQuestions } = require("../services/aiFallback");
const router = express.Router();
router.use(protect, studentOnly);

router.post("/questions", aiLimiter, async(req, res) => {
    const { jobRole, skillGaps } = req.body || {};

    if (
        typeof jobRole !== "string" ||
        !jobRole.trim() ||
        jobRole.length > 100 ||
        !Array.isArray(skillGaps) ||
        skillGaps.length > 15 ||
        !skillGaps.every(gap =>
            typeof gap === "string" &&
            gap.trim() &&
            gap.length <= 80
        )
    ) {
        return res.status(400).json({
            message: "Invalid job role or skill gaps"
        });
    }

    try {
        const { value: questions, mode } = await withFallback(
            () => generateQuestions(jobRole, skillGaps), () => offlineQuestions(jobRole, skillGaps));

        return res.status(200).json({ questions, mode });
    } catch {
        return res.status(503).json({
            message: "Question generation failed. Please try again."
        });
    }
});

module.exports = router;