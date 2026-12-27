const express = require("express");
const protect = require("../middleware/authMiddleware");
const matchResume = require("../services/resumeMatcher");

const studentOnly = require("../middleware/studentOnly");
const aiLimiter = require("../middleware/aiLimiter");

const { withFallback, offlineSkills } = require("../services/aiFallback");
const router = express.Router();
router.use(protect, studentOnly);

function removeBasicPersonalData(text) {
    return text
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]")
        .replace(/(?<![\w+])(?:\+91[ \t-]*)?\d(?:[ \t-]*\d){9}(?!\w)/g, "[PHONE]");
}

router.post("/match", aiLimiter, async(req, res) => {
    const { resumeText, jobDescription, consent } = req.body || {};

    if (consent !== true) {
        return res.status(400).json({
            message: "Consent required"
        });
    }

    if (
        typeof resumeText !== "string" ||
        typeof jobDescription !== "string" ||
        !resumeText.trim() ||
        !jobDescription.trim() ||
        resumeText.length > 12000 ||
        jobDescription.length > 12000
    ) {
        return res.status(400).json({
            message: "Invalid resume or job description"
        });
    }

    try {
        const input = {
            resumeText: removeBasicPersonalData(resumeText),
            jobDescription: removeBasicPersonalData(jobDescription),
            consent
        };
        const { value: result, mode } = await withFallback(
            () => matchResume(input), () => matchResume(input, offlineSkills));

        return res.status(200).json({ ...result, mode });
    } catch (error) {
        return res.status(503).json({
            message: "AI matching failed. Please try again."
        });
    }
});

module.exports = router;