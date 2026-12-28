const mongoose = require("mongoose");
const { validateEnvironment } = require("./config");

// Vercel supplies the stable production hostname before the first deployment.
if (!process.env.APP_ORIGIN && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    process.env.APP_ORIGIN = "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
}
const app = require("./app");
let connecting;

module.exports = async function handleRequest(req, res) {
    try {
        validateEnvironment();
    } catch {
        return res.status(503).json({ message: "Invalid service environment" });
    }
    // Session introspection only verifies a signed cookie.
    if (req.method === "GET" && req.url.split("?")[0] === "/api/auth/me") return app(req, res);
    try {
        if (mongoose.connection.readyState !== 1) {
            connecting ??= mongoose.connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 8000, maxPoolSize: 5
            }).finally(() => { connecting = undefined; });
            await connecting;
        }
    } catch (error) {
        const reason = error.code === 18 || error.code === 8000 ? "Database authentication failed"
            : error.name === "MongoParseError" ? "Invalid database URI"
            : "Database connection unavailable";
        return res.status(503).json({ message: reason });
    }
    return app(req, res);
};
