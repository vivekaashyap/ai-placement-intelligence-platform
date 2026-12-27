const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/userModel");
const jwt = require("jsonwebtoken");

const protect = require("../middleware/authMiddleware");
const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/api"
};

const router = express.Router();

router.post("/register", async(req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                message: "Valid email and password required"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Invalid email"
            });
        }

        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and max 72 bytes"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            email: email.trim().toLowerCase(),
            password: hashedPassword
        });

        res.status(201).json({
            message: "Registration successful",
            email: user.email
        });

    } catch (error) {
        res.status(400).json({ message: "Registration failed" });
    }
});

router.post("/login", async(req, res) => {
    try {
        const { email, password, role } = req.body || {};
        if (role !== undefined && !["student", "admin"].includes(role)) {
            return res.status(400).json({ message: "Select a valid workspace" });
        }

        if (typeof email !== "string" || typeof password !== "string" ||
            !email || !password || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Valid email and password required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // The requested workspace can restrict login. Only the stored role grants access.
        if (role !== undefined && role !== user.role) {
            return res.status(403).json({ message: "Your account does not have access to the selected workspace." });
        }
        const token = jwt.sign({ id: user._id, role: user.role },
            process.env.JWT_SECRET, { expiresIn: "1h" }
        );

        res.cookie("session", token, { ...cookieOptions, maxAge: 3600000 });
        res.json({ role: user.role });

    } catch (error) {
        res.status(500).json({ message: "Login failed" });
    }
});

router.get("/me", protect, (req, res) => res.json({ role: req.user.role }));

router.post("/logout", (req, res) => {
    res.clearCookie("session", cookieOptions).sendStatus(204);
});

module.exports = router;
