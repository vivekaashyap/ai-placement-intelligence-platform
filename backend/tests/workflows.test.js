const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const request = require("supertest");
const mongoose = require("mongoose");

process.env.JWT_SECRET = randomUUID();
process.env.AI_PROVIDER = "ollama";
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const app = require("../app");
const { execFileSync } = require("node:child_process");
const { resolve } = require("node:path");

test("student and admin career lifecycle", async (t) => {
    const mongo = await MongoMemoryServer.create({
        binary: { version: process.env.MONGOMS_VERSION || "7.0.24" },
        instance: { launchTimeout: 60000 }
    });
    t.after(async () => {
        try { await mongoose.disconnect(); } finally { await mongo.stop(); }
    });
    const uri = mongo.getUri("untamed_career_test");
    await mongoose.connect(uri);
    await request(app).get("/health").expect(200, { status: "ready" });
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    async function api(method, path, cookie, body, status = 200) {
        const call = request(app)[method]("/api/" + path);
        call.set("Origin", "http://localhost:5173");
        if (cookie) call.set("Cookie", cookie);
        if (body) call.send(body);
        return (await call.expect(status)).body;
    }
    async function account(role, alias = role) {
        const credentials = { email: alias + "@example.test", password: randomUUID() };
        if (role === "admin") {
            const env = { ...process.env, MONGO_URI: uri,
                ADMIN_EMAIL: credentials.email, ADMIN_PASSWORD: credentials.password };
            const script = resolve(__dirname, "../scripts/seedAdmin.js");
            execFileSync(process.execPath, [script], { env });
            execFileSync(process.execPath, [script], { env: { ...env, ADMIN_PASSWORD: randomUUID() } });
        } else {
            await api("post", "auth/register", null, { ...credentials, role: "admin" }, 201);
        }
        const denied = await request(app).post("/api/auth/login").set("Origin", "http://localhost:5173")
            .send({ ...credentials, role: role === "admin" ? "student" : "admin" }).expect(403);
        assert.equal(denied.headers["set-cookie"], undefined);
        const login = await request(app).post("/api/auth/login").set("Origin", "http://localhost:5173")
            .send({ ...credentials, role }).expect(200);
        assert.deepEqual(login.body, { role });
        const cookie = login.headers["set-cookie"][0];
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /SameSite=Strict/);
        return cookie.split(";")[0];
    }
    const admin = await account("admin");
    const student = await account("student");
    const company = await api("post", "companies", admin, {
        name: "Example", jobRole: "Engineer", package: 8, deadline: "2099-12-31"
    }, 201);
    const companyPath = "companies/" + company._id;
    await api("put", companyPath, admin, { package: 10 });
    assert.equal((await api("get", "companies", student))[0].package, 10);
    const application = { companyId: company._id };
    const criteria = { minCgpa: 8, batch: 2027, maxBacklogs: 0, allowedBranches: ["cse"] };
    await api("put", companyPath, admin, criteria);
    const profile = { name: "Demo", rollNumber: "R1", branch: "cse", batch: 2027, cgpa: 8,
        activeBacklogs: 0, skills: ["Java"] };
    const apply = () => api("post", "applications", student, application, 400);
    assert.match((await apply()).message, /profile/);
    await api("put", "profile", student, { ...profile, cgpa: 12 }, 400);
    for (const [override, reason] of [[{ cgpa: 7 }, /CGPA/], [{ batch: 2028 }, /batch/],
        [{ branch: "ECE" }, /branches/], [{ activeBacklogs: 1 }, /backlogs/]]) {
        await api("put", "profile", student, { ...profile, ...override });
        const [listed] = await api("get", "companies?availability=open&q=Engineer", student);
        assert.equal(listed.eligible, false);
        assert.match(listed.reason, reason);
        assert.equal((await apply()).message, listed.reason);
    }
    await api("put", "profile", student, profile);
    assert.equal((await api("get", "profile", student)).branch, "CSE");
    assert.equal((await api("get", "companies", student))[0].eligible, true);
    const record = await api("post", "applications", student, application, 201);
    assert.equal((await api("get", "companies", student))[0].alreadyApplied, true);
    const path = "applications/" + record._id;
    await api("post", "applications", student, application, 409);
    await api("delete", companyPath, admin, null, 409);
    await api("patch", path + "/status", admin, { status: "Shortlisted" });
    const updated = await api("post", path + "/rounds", admin, { name: "Technical", date: "2099-01-01" }, 201);
    await api("patch", path + "/rounds/" + updated.rounds[0]._id, admin, { result: "Passed" });
    assert.equal((await api("get", "applications/my", student))[0].rounds[0].result, "Passed");
    await api("get", "applications", admin);
    const other = await account("student", "other");
    await api("delete", path, other, null, 404);
    await api("patch", path + "/status", student, { status: "Selected" }, 403);
    const external = await api("post", "applications/off-campus", student,
        { companyName: "External Labs", jobRole: "Engineer" }, 201);
    const externalPath = "applications/off-campus/" + external._id;
    await api("patch", externalPath, other, { status: "Selected" }, 404);
    await api("delete", externalPath, other, null, 404);
    assert.deepEqual(await api("get", "applications/my", other), []);
    await api("patch", externalPath, student, { status: "Selected" });
    const [tracked] = await api("get", "applications/my?source=off-campus&status=Selected&q=labs", student);
    assert.equal(tracked._id, external._id);
    assert.equal((await api("get", "applications/my?limit=1&page=2", student))[0]._id, record._id);
    assert.equal((await api("get", "applications?q=student%40example", admin)).length, 1);
    assert.deepEqual(await api("get", "companies?q=.*", student), []);
    assert.deepEqual(await api("get", "companies?page=2&limit=1", student), []);
    const stats = await api("get", "analytics", admin);
    assert.equal(stats.totalApplications, 1);
    assert.equal(stats.statusCounts.Shortlisted, 1);
    assert.equal(stats.monthlyCounts[0].count, 1);
    assert.equal(stats.roundStats[0].passRate, 100);
    await api("delete", externalPath, student, null, 204);
    await api("delete", path, student);
    await api("delete", companyPath, admin);
    assert.equal((await api("get", "analytics", admin)).totalApplications, 0);

    // Stub only the model transport. All route validation and persistence run normally.
    const responses = [
        { skills: [{ name: "Java", evidence: "Java" }] },
        { skills: [{ name: "Java", evidence: "Java" }] },
        { technical: ["Explain inheritance?", "Define a class?", "Describe a method?"], hr: ["Why this role?", "How do you collaborate?"] },
        { correctness: "Good", clarity: "Clear", improvements: [], sampleAnswer: "Example" },
        { tasks: [{ skill: "Java", title: "Practice", description: "Write a method" }] },
        { tasks: [{ skill: "Java", title: "Practice again", description: "Write another method" }] }
    ];
    t.mock.method(global, "fetch", async () => Response.json({
        message: { content: JSON.stringify(responses.shift()) }
    }));
    const match = await api("post", "resume/match", student, { consent: true, resumeText: "Java", jobDescription: "Java" });
    assert.equal(match.score, 100);
    await api("post", "interview-coach/questions", student, { jobRole: "Engineer", skillGaps: ["Java"] });
    await api("post", "answer-feedback", student, { question: "Example?", answer: "Example" });
    const plan = await api("post", "preparation-plan", student, { skillGaps: ["Java"] }, 201);
    await api("patch", "preparation-plan/tasks/" + plan.tasks[0]._id, student, { completed: true });
    assert.equal((await api("get", "preparation-plan", student)).tasks[0].completed, true);
    const replacement = await api("post", "preparation-plan/regenerate", student);
    assert.equal(replacement.tasks[0].completed, false);
    assert.notEqual(replacement.tasks[0]._id, plan.tasks[0]._id);
    // A provider outage is isolated to generation. Saved plans and core features remain usable.
    global.fetch.mock.mockImplementation(async () => { throw new Error("offline"); });
    const offline = await api("post", "preparation-plan/regenerate", student);
    assert.equal(offline.mode, "offline");
    assert.equal(offline.tasks.length, 2);
    assert.equal((await api("get", "preparation-plan", student))._id, plan._id);
    await api("get", "companies", student);
    await api("delete", "preparation-plan", student, null, 204);
    await api("get", "preparation-plan", student, null, 404);
    await api("post", "preparation-plan/regenerate", student, null, 404);
});
