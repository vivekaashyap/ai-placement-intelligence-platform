const mongoose = require("mongoose");
const Application = require("../models/applicationModel");
const OffCampus = require("../models/offCampusModel");
const listQuery = require("../utils/listQuery");

async function listApplications(req, res, personal) {
    const statuses = Application.schema.path("status").enumValues;
    const paging = listQuery(req, res, { status: statuses, source: personal ? ["campus", "off-campus"] : ["campus"] });
    if (!paging) return;
    const match = {};
    if (personal) match.user = new mongoose.Types.ObjectId(req.user.id);
    if (req.query.status) match.status = req.query.status;

    const campus = [
        { $match: match },
        { $lookup: { from: "companies", localField: "company", foreignField: "_id", as: "company" } },
        { $set: { company: { $first: "$company" }, source: "campus" } }
    ];
    const external = [
        { $match: match },
        { $set: { company: { name: "$companyName", jobRole: "$jobRole" }, source: "off-campus" } }
    ];
    const externalOnly = req.query.source === "off-campus";
    const stages = externalOnly ? external : campus;
    if (personal && !req.query.source) {
        stages.push({ $unionWith: { coll: OffCampus.collection.name, pipeline: external } });
    }
    if (!personal) {
        stages.push({ $lookup: { from: "users", localField: "user", foreignField: "_id",
            pipeline: [{ $project: { email: 1, role: 1 } }], as: "user" } },
            { $set: { user: { $first: "$user" } } });
    }
    if (paging.search) {
        const fields = ["company.name", "company.jobRole"];
        if (!personal) fields.push("user.email");
        stages.push({ $match: { $or: fields.map(field => ({ [field]: paging.search })) } });
    }
    stages.push({ $facet: {
        items: [{ $sort: { createdAt: -1, _id: -1 } }, { $skip: paging.skip }, { $limit: paging.limit }],
        count: [{ $count: "total" }]
    } });
    const model = externalOnly ? OffCampus : Application;
    const [result] = await model.aggregate(stages);
    res.set("X-Total-Count", String(result.count[0]?.total || 0)).json(result.items);
}

module.exports = listApplications;
