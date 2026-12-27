const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    const token = (req.headers.cookie || "").split(";")
        .map(part => part.trim()).find(part => part.startsWith("session="))?.slice(8);
    if (!token) return res.status(401).json({ message: "Login required" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = protect;