const express = require("express");
const Application = require("../models/applicationModel");
const Company = require("../models/companyModel");
const protect = require("../middleware/authMiddleware");
const User = require("../models/userModel");
const eligibilityReason = require("../services/eligibility");
const studentOnly = require("../middleware/studentOnly");
const OffCampus = require("../models/offCampusModel");
const listApplications = require("../services/listApplications");
const adminOnly = require("../middleware/adminMiddleware");

const router = express.Router();
router.use(protect);

router.post("/", async(req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Only students can apply"
            });
        }

        const { companyId } = req.body;

        const company = await Company.findById(companyId);

        if (!company) {
            return res.status(404).json({
                message: "Company not found"
            });
        }

        const user = await User.findById(req.user.id).select("profile").lean();
        const reason = eligibilityReason(company, user?.profile);
        if (reason) return res.status(400).json({ message: reason });

        const application = await Application.create({
            user: req.user.id,
            company: companyId
        });

        res.status(201).json(application);

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Already applied"
            });
        }

        res.status(400).json({ message: "Application failed" });
    }
});

router.get("/my", studentOnly, (req, res) => listApplications(req, res, true));

router.post("/off-campus", studentOnly, async (req, res) => {
    const { companyName, jobRole, status } = req.body || {};
    const entry = await OffCampus.create({ user: req.user.id, companyName, jobRole, status });
    res.status(201).json(entry);
});

router.patch("/off-campus/:id", studentOnly, async (req, res) => {
    if (typeof req.body?.status !== "string") return res.status(400).json({ message: "Status required" });
    const entry = await OffCampus.findOneAndUpdate({ _id: req.params.id, user: req.user.id },
        { $set: { status: req.body.status } }, { returnDocument: "after", runValidators: true });
    if (!entry) return res.status(404).json({ message: "Application not found" });
    res.json(entry);
});

router.delete("/off-campus/:id", studentOnly, async (req, res) => {
    const entry = await OffCampus.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!entry) return res.status(404).json({ message: "Application not found" });
    res.sendStatus(204);
});

router.patch("/:id/status", adminOnly, async(req, res) => {
    try {
        const application = await Application.findByIdAndUpdate(
            req.params.id, { status: req.body.status }, { returnDocument: "after", runValidators: true }
        );

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        res.status(200).json(application);
    } catch (error) {
        res.status(400).json({
            message: "Invalid application ID or status"
        });
    }
});

router.delete("/:id", async(req, res) => {
    try {
        const application = await Application.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!application) {
            return res.status(404).json({
                message: "Application not found"
            });
        }

        res.status(200).json({
            message: "Application withdrawn successfully"
        });
    } catch (error) {
        res.status(400).json({
            message: "Invalid application ID"
        });
    }
});

router.get("/", adminOnly, (req, res) => listApplications(req, res, false));

router.post("/:id/rounds", adminOnly, async (req, res) => {
  try {
    const { name, date, result, feedback } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      typeof date !== "string" ||
      !date.trim() ||
      Number.isNaN(Date.parse(date))
    ) {
      return res.status(400).json({
        message: "Valid round name and date required",
      });
    }

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          rounds: { name, date, result, feedback },
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    res.status(201).json(application);
  } catch (error) {
    res.status(400).json({
      message: "Invalid application ID or round data",
    });
  }
});

router.patch("/:id/rounds/:roundId", adminOnly, async (req, res) => {
  try {
    const { result, feedback } = req.body || {};

    if (!["Pending", "Passed", "Failed"].includes(result)) {
      return res.status(400).json({
        message: "Invalid round result",
      });
    }

    if (
      feedback !== undefined &&
      (typeof feedback !== "string" || feedback.length > 2000)
    ) {
      return res.status(400).json({
        message: "Invalid feedback",
      });
    }

    const updates = {
      "rounds.$.result": result,
    };

    if (feedback !== undefined) {
      updates["rounds.$.feedback"] = feedback;
    }

    const application = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        "rounds._id": req.params.roundId,
      },
      { $set: updates },
      { returnDocument: "after", runValidators: true },
    );

    if (!application) {
      return res.status(404).json({
        message: "Application or round not found",
      });
    }

    return res.json(application);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid application or round ID",
      });
    }

    return res.status(500).json({
      message: "Round update failed",
    });
  }
});

module.exports = router;