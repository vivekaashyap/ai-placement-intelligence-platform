const express = require("express");
const User = require("../models/userModel");
const protect = require("../middleware/authMiddleware");
const studentOnly = require("../middleware/studentOnly");

const router = express.Router();
router.use(protect, studentOnly);

router.get("/", async (req, res) => {
    const user = await User.findById(req.user.id).select("profile").lean();
    if (!user) return res.status(404).json({ message: "Account unavailable" });
    res.json(user.profile || null);
});

router.put("/", async (req, res) => {
    if (!req.body || !Array.isArray(req.body.skills)) {
        return res.status(400).json({ message: "A complete profile with a skills list is required" });
    }
    const user = await User.findByIdAndUpdate(req.user.id, { $set: { profile: req.body } },
        { runValidators: true, returnDocument: "after" }).select("profile");
    if (!user) return res.status(404).json({ message: "Account unavailable" });
    res.json(user.profile);
});

module.exports = router;
