const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const generateJson = require("../services/aiProvider");
const { aiConfig, validateEnvironment } = require("../config");

test("readiness reflects database connectivity and includes defensive headers", async () => {
    await request(app).get("/health").expect(503, { status: "unavailable" })
        .expect("X-Content-Type-Options", "nosniff").expect("X-Frame-Options", "DENY")
        .expect("Content-Security-Policy", /frame-ancestors 'none'/);
});

test("production requires an HTTPS origin and a sufficiently long JWT secret", () => {
    const env = { NODE_ENV: "production", MONGO_URI: "mongodb://localhost/demo", JWT_SECRET: "x".repeat(32),
        APP_ORIGIN: "https://example.test" };
    assert.equal(validateEnvironment(env).port, 5000);
    for (const changes of [{ JWT_SECRET: "short" }, { APP_ORIGIN: "http://example.test" },
        { MONGO_URI: "invalid" }, { PORT: "0" }, { AI_PROVIDER: "unknown" }, { AI_TIMEOUT_MS: "NaN" }]) {
        assert.throws(() => validateEnvironment({ ...env, ...changes }));
    }
    assert.throws(() => aiConfig({ AI_PROVIDER: "cloud" }));
});

test("cloud adapter sends the selected schema and reads chat completions", async t => {
    const old = { ...process.env };
    const config = { AI_PROVIDER: "cloud", CLOUD_AI_URL: "https://example.test/completions",
        CLOUD_AI_MODEL: "test-model", CLOUD_AI_KEY: "fixture" };
    Object.assign(process.env, config);
    t.after(() => {
        for (const key of Object.keys(config)) {
            if (old[key] === undefined) delete process.env[key];
            else process.env[key] = old[key];
        }
    });
    const schema = { type: "object" };
    const transport = t.mock.method(global, "fetch", async (url, options) => {
        assert.equal(url, config.CLOUD_AI_URL);
        assert.equal(options.headers.Authorization, "Bearer fixture");
        assert.deepEqual(JSON.parse(options.body).response_format.json_schema.schema, schema);
        return Response.json({ choices: [{ message: { content: '{"ok":true}' } }] });
    });
    assert.deepEqual(await generateJson({ schema, messages: [] }), { ok: true });
    process.env.AI_PROVIDER = "disabled";
    await assert.rejects(generateJson({ schema, messages: [] }), /unavailable/);
    assert.equal(transport.mock.callCount(), 1);
});
