function httpUrl(value, key, httpsOnly = false) {
    let url;
    try { url = new URL(value); } catch { throw new Error("Invalid " + key); }
    if (!(httpsOnly ? ["https:"] : ["http:", "https:"]).includes(url.protocol) ||
        url.username || url.password || url.search || url.hash) throw new Error("Invalid " + key);
    return url;
}

function aiConfig(env = process.env) {
    const provider = env.AI_PROVIDER || (env.GROQ_API_KEY?.trim() ? "groq" : "ollama");
    if (!["ollama", "cloud", "groq", "disabled"].includes(provider)) throw new Error("Invalid AI_PROVIDER");
    const timeout = Number(env.AI_TIMEOUT_MS || 300000);
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 300000) throw new Error("Invalid AI_TIMEOUT_MS");
    if (provider === "disabled") return { provider };
    if (provider === "groq") {
        if (!env.GROQ_API_KEY?.trim()) throw new Error("Set GROQ_API_KEY");
        return { provider, timeout, key: env.GROQ_API_KEY.trim(),
            url: "https://api.groq.com/openai/v1/chat/completions",
            model: env.GROQ_MODEL || "openai/gpt-oss-20b" };
    }
    if (provider === "cloud") {
        if (!env.CLOUD_AI_KEY?.trim() || !env.CLOUD_AI_MODEL?.trim()) throw new Error("Set CLOUD_AI_KEY and CLOUD_AI_MODEL");
        return { provider, timeout, url: httpUrl(env.CLOUD_AI_URL, "CLOUD_AI_URL", true).href,
            key: env.CLOUD_AI_KEY, model: env.CLOUD_AI_MODEL };
    }
    const host = httpUrl(env.OLLAMA_BASE_URL || "http://127.0.0.1:11434", "OLLAMA_BASE_URL");
    return { provider, timeout, url: new URL("/api/chat", host).href, model: env.OLLAMA_MODEL || "qwen3:1.7b" };
}

function validateEnvironment(env = process.env) {
    const production = env.NODE_ENV === "production";
    if (!/^mongodb(?:\+srv)?:\/\/[^\s]+$/.test(env.MONGO_URI || "")) throw new Error("Invalid MONGO_URI");
    if (!env.JWT_SECRET?.trim() || (production && Buffer.byteLength(env.JWT_SECRET) < 32)) {
        throw new Error("Set JWT_SECRET (at least 32 bytes in production)");
    }
    const port = Number(env.PORT || 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
    if (production || env.APP_ORIGIN) {
        const origin = httpUrl(env.APP_ORIGIN, "APP_ORIGIN", production);
        if (origin.pathname !== "/") throw new Error("APP_ORIGIN must contain only the origin");
    }
    aiConfig(env);
    return { port, host: env.HOST || "0.0.0.0" };
}
module.exports = { aiConfig, validateEnvironment };
