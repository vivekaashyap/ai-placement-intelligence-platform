require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/userModel");

async function seedAdmin() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!process.env.MONGO_URI || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !password || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new Error("Invalid seed settings");
    }

    await mongoose.connect(process.env.MONGO_URI);
    await User.init();
    // The role filter and unique email index prevent promotion of an existing student.
    await User.updateOne({ email, role: "admin" }, {
        $setOnInsert: { email, role: "admin", password: await bcrypt.hash(password, 10) }
    }, { upsert: true, runValidators: true });
}

seedAdmin().catch(() => {
    console.error("Admin seed failed. Check configuration, database access and email availability.");
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
