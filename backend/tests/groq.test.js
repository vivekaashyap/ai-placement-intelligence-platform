const { test } = require("node:test");
const assert = require("node:assert/strict");
const generateJson = require("../services/aiProvider");
const { aiConfig } = require("../config");
const { withFallback, offlineQuestions, offlinePlan, offlineSkills } = require("../services/aiFallback");
const questions = require("../services/interviewCoach");
const match = require("../services/resumeMatcher");
const plan = require("../services/generatePreparationPlan");

test("Groq uses a backend-only key and parses chat completions", async t => {
    const saved = { ...process.env };
    Object.assign(process.env, { AI_PROVIDER: "groq", GROQ_API_KEY: "fixture" });
    t.after(() => {
        for (const key of ["AI_PROVIDER", "GROQ_API_KEY"]) {
            if (saved[key] === undefined) delete process.env[key];
            else process.env[key] = saved[key];
        }
    });
    assert.throws(() => aiConfig({ AI_PROVIDER: "groq" }));
    t.mock.method(global, "fetch", async (url, options) => {
        assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
        assert.equal(options.headers.Authorization, "Bearer fixture");
        assert.equal(JSON.parse(options.body).response_format.type, "json_schema");
        return Response.json({ choices: [{ message: { content: '{"ok":true}' } }] });
    });
    assert.deepEqual(await generateJson({ schema: { type: "object" }, messages: [] }), { ok: true });
});

test("rate limits fall back for all three features", async t => {
    const old = process.env.AI_PROVIDER;
    process.env.AI_PROVIDER = "ollama";
    t.after(() => { if (old === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = old; });
    t.mock.method(global, "fetch", async () => new Response("", { status: 429 }));
    const coach = await withFallback(() => questions("Engineer", ["Docker"]), () => offlineQuestions("Engineer", ["Docker"]));
    const resume = await withFallback(
        () => match({ resumeText: "React, Docker", jobDescription: "React, Node.js", consent: true }),
        () => match({ resumeText: "React, Docker", jobDescription: "React, Node.js", consent: true }, offlineSkills));
    const study = await withFallback(() => plan(["Docker"]), () => offlinePlan(["Docker"]));
    assert.equal(coach.mode, "offline");
    assert.equal(coach.value.length, 5);
    assert.equal(resume.mode, "offline");
    assert.equal(resume.value.score, 50);
    assert.equal(study.mode, "offline");
    assert.equal(study.value.length, 2);
});

test("fallback does not hide input validation errors", async () => {
    await assert.rejects(withFallback(() => questions("", []), () => []), /Invalid input/);
});
