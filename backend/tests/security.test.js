const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");

// Sirf automated tests ke liye
process.env.JWT_SECRET = "test-only-secret";

const app = require("../app");

test("Missing token is rejected", async() => {
    const response = await request(app)
        .get("/api/analytics");

    assert.equal(response.status, 401);
});

test("Invalid token is rejected", async() => {
    const response = await request(app)
        .get("/api/analytics")
        .set("Cookie", "session=invalid-token");

    assert.equal(response.status, 401);
});

test("Student cannot access admin analytics", async() => {
    const token = jwt.sign({
            id: "507f1f77bcf86cd799439011",
            role: "student"
        },
        process.env.JWT_SECRET, { expiresIn: "5m" }
    );

    const response = await request(app)
        .get("/api/analytics")
        .set("Cookie", `session=${token}`);

    assert.equal(response.status, 403);
});
const origin = "http://localhost:5173";
function session(id) {
    return "session=" + jwt.sign({ id, role: "student" }, process.env.JWT_SECRET);
}

test("mutations require a trusted origin, including login and logout", async () => {
    for (const path of ["/api/auth/login", "/api/auth/logout"]) {
        await request(app).post(path).expect(403);
        await request(app).post(path).set("Origin", "https://example.org").expect(403);
    }
    const logout = await request(app).post("/api/auth/logout").set("Origin", origin).expect(204);
    assert.match(logout.headers["set-cookie"][0], /session=;.*Expires=Thu, 01 Jan 1970/);
});

test("AI routes share a per-user budget", async () => {
    const post = (path, id) => request(app).post("/api/" + path)
        .set("Origin", origin).set("Cookie", session(id)).send({});
    for (let i = 0; i < 20; i++) await post("answer-feedback", "first").expect(400);
    for (const path of ["resume/match", "answer-feedback", "interview-coach/questions",
        "preparation-plan", "preparation-plan/regenerate"]) {
        await post(path, "first").expect(429);
    }
    await post("answer-feedback", "second").expect(400);
});

test("phone numbers are redacted in both inputs before model transport", async t => {
    const prompts = [];
    t.mock.method(global, "fetch", async (url, options) => {
        prompts.push(JSON.parse(options.body).messages.at(-1).content);
        return Response.json({ message: { content: '{"skills":[]}' } });
    });
    await request(app).post("/api/resume/match").set("Origin", origin).set("Cookie", session("third"))
        .send({ consent: true, resumeText: "+91 98765 43210 and +919876543210",
            jobDescription: "987 654 3210 or 9876543210" }).expect(200);
    assert.deepEqual(prompts, ["[PHONE] and [PHONE]", "[PHONE] or [PHONE]"]);
});

test("unexpected database errors return a generic JSON response", async t => {
    const Company = require("../models/companyModel");
    t.mock.method(Company, "find", () => { throw new Error("private details"); });
    await request(app).get("/api/companies").set("Cookie", session("reader"))
        .expect(500, { message: "Internal server error" });
});
