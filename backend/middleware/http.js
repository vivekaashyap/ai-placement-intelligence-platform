function requestLog(req, res, next) {
    const start = performance.now();
    res.once("finish", () => {
        // Route templates exclude query strings, submitted text, identifiers and credentials.
        console.info(JSON.stringify({ event: "http", method: req.method, route: req.route ? req.baseUrl + req.route.path : "(middleware)",
            status: res.statusCode, durationMs: Math.round(performance.now() - start) }));
    });
    next();
}

function securityHeaders(req, res, next) {
    res.set({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    });
    if (process.env.NODE_ENV === "production") res.set("Strict-Transport-Security", "max-age=31536000");
    next();
}
module.exports = { requestLog, securityHeaders };
