const express = require("express");
const protect = require("../middleware/authMiddleware");
const PreparationPlan = require("../models/preparationPlanModel");
const generatePreparationPlan = require("../services/generatePreparationPlan");

const studentOnly = require("../middleware/studentOnly");
const aiLimiter = require("../middleware/aiLimiter");

const { withFallback, offlinePlan } = require("../services/aiFallback");
const router = express.Router();
router.use(protect, studentOnly);

router.post("/", aiLimiter, async(req, res) => {
    const { skillGaps } = req.body || {};

    if (!Array.isArray(skillGaps) ||
        skillGaps.length < 1 ||
        skillGaps.length > 10 ||
        !skillGaps.every(skill =>
            typeof skill === "string" &&
            skill.trim() &&
            skill.length <= 80
        )
    ) {
        return res.status(400).json({
            message: "Invalid skill gaps"
        });
    }

    try {
        const existingPlan = await PreparationPlan.findOne({
            user: req.user.id
        });

        if (existingPlan) {
            return res.status(409).json({
                message: "Preparation plan already exists"
            });
        }

        const { value: tasks, mode } = await withFallback(
            () => generatePreparationPlan(skillGaps), () => offlinePlan(skillGaps));

        const plan = await PreparationPlan.create({
            user: req.user.id,
            skillGaps,
            tasks
        });

        return res.status(201).json({ ...plan.toObject(), mode });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Preparation plan already exists"
            });
        }


        return res.status(503).json({
            message: "Preparation plan generation failed"
        });
    }
});
router.get("/", async(req, res) => {
    try {
        const plan = await PreparationPlan.findOne({
            user: req.user.id
        });

        if (!plan) {
            return res.status(404).json({
                message: "Preparation plan not found"
            });
        }

        return res.json(plan);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to load plan"
        });
    }
});

router.patch("/tasks/:taskId", async(req, res) => {
    const { completed } = req.body || {};

    if (
        typeof completed !== "boolean" ||
        !/^[a-fA-F0-9]{24}$/.test(req.params.taskId)
    ) {
        return res.status(400).json({
            message: "Invalid task ID or completed value"
        });
    }

    try {
        const plan = await PreparationPlan.findOneAndUpdate({
            user: req.user.id,
            "tasks._id": req.params.taskId
        }, {
            $set: {
                "tasks.$.completed": completed
            }
        }, {
            returnDocument: "after",
            runValidators: true
        });

        if (!plan) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        return res.json(plan);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update task"
        });
    }
});

router.delete("/", async (req, res) => {
    const plan = await PreparationPlan.findOneAndDelete({ user: req.user.id });
    if (!plan) return res.status(404).json({ message: "Preparation plan not found" });
    res.sendStatus(204);
});

router.post("/regenerate", aiLimiter, async (req, res) => {
    const plan = await PreparationPlan.findOne({ user: req.user.id });
    if (!plan) return res.status(404).json({ message: "Preparation plan not found" });

    const { value: tasks, mode } = await withFallback(
        () => generatePreparationPlan(plan.skillGaps), () => offlinePlan(plan.skillGaps));
    // Preserve edits made while the model was generating the replacement tasks.
    const updated = await PreparationPlan.findOneAndUpdate(
        { _id: plan._id, user: req.user.id, updatedAt: plan.updatedAt },
        { $set: { tasks } },
        { returnDocument: "after", runValidators: true }
    );
    if (!updated) return res.status(409).json({ message: "Plan changed. Reload and try again." });
    res.json({ ...updated.toObject(), mode });
});

module.exports = router;