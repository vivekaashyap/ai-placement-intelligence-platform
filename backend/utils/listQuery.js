function listQuery(req, res, filters) {
    const { page = "1", limit = "10", q = "" } = req.query;
    if (![page, limit].every(value => typeof value === "string" && /^[1-9][0-9]{0,5}$/.test(value)) ||
        Number(limit) > 100 || typeof q !== "string" || q.length > 100 ||
        Object.entries(filters).some(([key, options]) => req.query[key] && !options.includes(req.query[key]))) {
        res.status(400).json({ message: "Invalid pagination, search or filter" });
        return null;
    }
    return { skip: (Number(page) - 1) * Number(limit), limit: Number(limit),
        search: q.trim() ? new RegExp(RegExp.escape(q.trim()), "i") : null };
}

module.exports = listQuery;
