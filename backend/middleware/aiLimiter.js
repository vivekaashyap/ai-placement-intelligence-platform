const { rateLimit } = require("express-rate-limit");

// All model-backed routes share a budget keyed by the authenticated user.
module.exports = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    keyGenerator: req => req.user.id,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "AI request limit reached. Try again later." }
});
