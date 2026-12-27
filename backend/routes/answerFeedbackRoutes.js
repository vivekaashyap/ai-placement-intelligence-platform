const express = require("express");
const protect = require("../middleware/authMiddleware");
const getAnswerFeedback = require("../services/answerFeedback");

const studentOnly = require("../middleware/studentOnly");
const aiLimiter = require("../middleware/aiLimiter");

const router = express.Router();
router.use(protect, studentOnly);

router.post("/", aiLimiter, async(req, res) => {
    const { question, answer } = req.body || {};

    if (
        typeof question !== "string" ||
        !question.trim() ||
        question.length > 1000 ||
        typeof answer !== "string" ||
        !answer.trim() ||
        answer.length > 4000
    ) {
        return res.status(400).json({
            message: "Invalid question or answer"
        });
    }

    try {
        const feedback = await getAnswerFeedback(question, answer);

        return res.status(200).json({ feedback });
    } catch {
        return res.status(503).json({
            message: "Feedback generation failed. Please try again."
        });
    }
});

module.exports = router;