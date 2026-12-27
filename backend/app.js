const express = require("express");
const errorHandler = require("./middleware/errorHandler");
const { rateLimit } = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const companyRoutes = require("./routes/companyRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const profileRoutes = require("./routes/profileRoutes");
const matcherRoutes = require("./routes/matcherRoutes");
const interviewCoachRoutes = require("./routes/interviewCoachRoutes");
const answerFeedbackRoutes = require("./routes/answerFeedbackRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const preparationPlanRoutes = require("./routes/preparationPlanRoutes");

const mongoose = require("mongoose");
const { requestLog, securityHeaders } = require("./middleware/http");
const app = express();
app.disable("x-powered-by");
app.use(requestLog, securityHeaders);
app.get("/health", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.set("Cache-Control", "no-store").status(ready ? 200 : 503).json({ status: ready ? "ready" : "unavailable" });
});

// Serve the optional production build alongside the existing API.
app.use("/dashboard", express.static(require("node:path").join(__dirname, "../frontend/dist")));

const localOrigins = ["localhost", "127.0.0.1"].flatMap(host =>
    [5173, process.env.PORT || 5000].map(port => "http://" + host + ":" + port)
);
const allowedOrigins = process.env.APP_ORIGIN ? [new URL(process.env.APP_ORIGIN).origin]
    : process.env.NODE_ENV === "production" ? [] : localOrigins;

app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !allowedOrigins.includes(req.get("Origin"))) {
        return res.status(403).json({ message: "Trusted Origin required" });
    }
    next();
});

app.use(express.json());

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: {
        message: "Too many requests. Try again later."
    }
});

app.use(["/api/auth/login", "/api/auth/register"], authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/resume", matcherRoutes);
app.use("/api/interview-coach", interviewCoachRoutes);
app.use("/api/answer-feedback", answerFeedbackRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/preparation-plan", preparationPlanRoutes);

app.get("/", (req, res) => {
    if (process.env.NODE_ENV === "production") return res.redirect("/dashboard/");
    res.send("Placement Tracker API is running");
});

app.use(errorHandler);

module.exports = app;
