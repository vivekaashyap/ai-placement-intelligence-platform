const { aiConfig } = require("../config");

class AIUnavailableError extends Error {
    constructor() {
        super("AI unavailable");
        this.name = "AIUnavailableError";
    }
}

// Keep provider credentials and wire formats inside the backend.
async function generateJson({ schema, messages, temperature }) {
    const config = aiConfig();
    if (config.provider === "disabled") throw new AIUnavailableError();
    const cloud = ["cloud", "groq"].includes(config.provider);
    const headers = { "Content-Type": "application/json" };
    if (cloud) headers.Authorization = "Bearer " + config.key;
    const body = cloud
        ? { model: config.model, messages, temperature, response_format: {
            type: "json_schema", json_schema: { name: "untamed_career_result", schema }
        } }
        : { model: config.model, messages, stream: false, think: false, format: schema,
            options: temperature === undefined ? undefined : { temperature } };

    try {
        const response = await fetch(config.url, {
            method: "POST", headers, body: JSON.stringify(body), redirect: "error",
            signal: AbortSignal.timeout(config.timeout)
        });
        if (!response.ok) throw new AIUnavailableError();
        const result = await response.json();
        return JSON.parse(cloud ? result.choices?.[0]?.message?.content : result.message?.content);
    } catch {
        // Never surface provider responses, credentials or request text.
        throw new AIUnavailableError();
    }
}

module.exports = generateJson;
module.exports.AIUnavailableError = AIUnavailableError;
