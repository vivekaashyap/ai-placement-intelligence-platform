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
        if (mongoose.connection.readyState !== 1) {
            connecting ??= mongoose.connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 8000, maxPoolSize: 5
            }).finally(() => { connecting = undefined; });
            await connecting;
        }
    } catch {
        return res.status(503).json({ message: "Database or service configuration unavailable" });
    }
    return app(req, res);
};
