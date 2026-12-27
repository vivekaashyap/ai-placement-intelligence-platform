const Application = require("../models/applicationModel");

function percentage(part, total) {
    return total ? Number((100 * part / total).toFixed(2)) : 0;
}

const countWhen = (field, value) => ({ $sum: { $cond: [{ $eq: [field, value] }, 1, 0] } });
const month = { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "UTC" } };

async function getApplicationAnalytics() {
    const [summary] = await Application.aggregate([{ $facet: {
        statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        months: [{ $match: { createdAt: { $type: "date" } } },
            { $group: { _id: month, count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        companies: [
            { $group: { _id: { company: "$company", month }, count: { $sum: 1 },
                selected: countWhen("$status", "Selected") } },
            { $group: { _id: "$_id.company", applications: { $sum: "$count" }, selected: { $sum: "$selected" },
                months: { $push: { month: "$_id.month", count: "$count" } } } },
            { $lookup: { from: "companies", localField: "_id", foreignField: "_id", as: "company" } },
            { $project: { applications: 1, selected: 1, months: 1,
                name: { $ifNull: [{ $first: "$company.name" }, "Company unavailable"] } } },
            { $sort: { applications: -1, _id: 1 } }
        ],
        rounds: [
            { $unwind: "$rounds" }, { $match: { "rounds.name": { $type: "string", $ne: "" } } },
            { $group: { _id: { $toLower: { $trim: { input: "$rounds.name" } } }, name: { $first: "$rounds.name" },
                passed: countWhen("$rounds.result", "Passed"), failed: countWhen("$rounds.result", "Failed"),
                pending: countWhen("$rounds.result", "Pending") } }, { $sort: { _id: 1 } }
        ]
    } }]);
    const statusCounts = Object.fromEntries(Application.schema.path("status").enumValues.map(status => [status, 0]));
    let totalApplications = 0;
    for (const { _id, count } of summary.statuses) {
        statusCounts[_id] = count;
        totalApplications += count;
    }
    return {
        totalApplications, statusCounts, selectionRate: percentage(statusCounts.Selected, totalApplications),
        monthlyCounts: summary.months.map(({ _id, count }) => ({ month: _id, count })),
        companyTrends: summary.companies.map(({ months, ...company }) => ({ ...company,
            monthly: Object.fromEntries(months.filter(item => item.month).map(item => [item.month, item.count])) })),
        roundStats: summary.rounds.map(round => ({ ...round, passRate: percentage(round.passed, round.passed + round.failed) }))
    };
}

module.exports = getApplicationAnalytics;
