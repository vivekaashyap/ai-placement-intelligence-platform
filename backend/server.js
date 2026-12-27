require("dotenv").config();
const mongoose = require("mongoose");
const { validateEnvironment } = require("./config");
const { port, host } = validateEnvironment();
const app = require("./app");

async function start() {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    const server = app.listen(port, host, () => console.info("Placement Tracker listening on port " + port));
    function shutdown() {
        server.close(() => mongoose.disconnect().catch(() => { process.exitCode = 1; }));
    }
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
}

start().catch(() => {
    console.error("Database connection failed");
    process.exitCode = 1;
});
