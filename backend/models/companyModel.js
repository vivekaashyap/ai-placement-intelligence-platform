const mongoose = require("mongoose");

const companySchema = new mongoose.Schema({
    minCgpa: { type: Number, min: 0, max: 10 },
    allowedBranches: [{ type: String, required: true, trim: true, uppercase: true, maxlength: 80 }],
    batch: { type: Number, min: 1900, max: 9999, validate: value => value == null || Number.isInteger(value) },
    maxBacklogs: { type: Number, min: 0, validate: value => value == null || Number.isInteger(value) },
    name: {
        type: String,
        required: true
    },
    jobRole: {
        type: String,
        required: true
    },
    package: {
        type: Number,
        required: true
    },
    deadline: {
        type: Date,
        required: true
    }
});

module.exports = mongoose.model("Company", companySchema);