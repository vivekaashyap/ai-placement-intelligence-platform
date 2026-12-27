const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    rollNumber: { type: String, required: true, trim: true, maxlength: 50 },
    branch: { type: String, required: true, trim: true, uppercase: true, maxlength: 80 },
    batch: { type: Number, required: true, min: 1900, max: 9999, validate: Number.isInteger },
    cgpa: { type: Number, required: true, min: 0, max: 10 },
    activeBacklogs: { type: Number, required: true, min: 0, validate: Number.isInteger },
    skills: { type: [{ type: String, trim: true, required: true, maxlength: 80 }],
        validate: skills => skills.length <= 100 }
}, { _id: false, strict: "throw" });

const userSchema = new mongoose.Schema({
    profile: profileSchema,
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["student", "admin"],
        default: "student"
    }
});

module.exports = mongoose.model("User", userSchema);