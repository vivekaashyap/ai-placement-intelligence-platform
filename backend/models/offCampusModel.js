const mongoose = require("mongoose");
const Application = require("./applicationModel");

const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    companyName: { type: String, trim: true, required: true, maxlength: 150 },
    jobRole: { type: String, trim: true, required: true, maxlength: 150 },
    status: { type: String, required: true, enum: Application.schema.path("status").enumValues, default: "Applied" }
}, { timestamps: true });

module.exports = mongoose.model("OffCampus", schema);
