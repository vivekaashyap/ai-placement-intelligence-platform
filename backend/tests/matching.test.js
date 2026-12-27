const { test } = require("node:test");
const assert = require("node:assert/strict");
const matchResume = require("../services/resumeMatcher");
const extractSkills = require("../services/skillExtractor");

function mockExtractor(t, skills) {
    t.mock.method(global, "fetch", async () => Response.json({
        message: { content: JSON.stringify({ skills }) }
    }));
}

test("aliases score as canonical skills and preserve verbatim evidence", async t => {
    mockExtractor(t, [{ name: "ReactJS", evidence: "ReactJS" }]);
    for (const alias of ["ReactJS", "React.js"]) {
        const result = await matchResume({
            consent: true, resumeText: alias + ", NodeJS, Express.js", jobDescription: "React, Node.js, Express"
        });
        assert.equal(result.score, 100);
        assert.deepEqual(result.matchedSkills.map(skill => skill.resumeEvidence), [alias, "NodeJS", "Express.js"]);
    }
});

test("express in ordinary prose is excluded even if the model proposes it", async t => {
    mockExtractor(t, [{ name: "Express", evidence: "express ideas" }]);
    assert.deepEqual(await extractSkills("ability to express ideas"), []);
});
