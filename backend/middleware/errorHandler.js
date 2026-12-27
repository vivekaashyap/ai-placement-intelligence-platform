function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    if (error.code === 11000) return res.status(409).json({ message: "Record already exists" });
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Request too large" });
    if (error.type === "entity.parse.failed" || ["ValidationError", "CastError", "StrictModeError"].includes(error.name)) {
        return res.status(400).json({ message: "Invalid request data" });
    }
    return res.status(500).json({ message: "Internal server error" });
}

module.exports = errorHandler;
