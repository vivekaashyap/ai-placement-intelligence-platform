const { AIUnavailableError } = require("./aiProvider");
const extractSkills = require("./skillExtractor");

// Use deterministic study material when the provider is unavailable.
async function withFallback(generate, fallback) {
    try {
        return { value: await generate(), mode: "ai" };
    } catch (error) {
        if (!(error instanceof AIUnavailableError) && !/^Invalid AI/.test(error.message)) throw error;
        return { value: await fallback(), mode: "offline" };
    }
}

function offlineQuestions(role, skills) {
    const topics = skills.length ? skills : [role + " fundamentals"];
    return [
        ...Array.from({ length: 3 }, (_, i) => ({
            type: "technical",
            question: [
                "Explain the fundamentals of " + topics[i % topics.length] + " and give an example.",
                "How would you debug a problem involving " + topics[i % topics.length] + "?",
                "What trade-offs would you consider when using " + topics[i % topics.length] + "?"
            ][i]
        })),
        { type: "hr", question: "Why are you interested in the " + role + " role?" },
        { type: "hr", question: "Describe a time you overcame a challenge and what you learned." }
    ];
}

function offlinePlan(skills) {
    return skills.flatMap(skill => [
        { skill, title: "Study " + skill + " fundamentals",
            description: "Review the core concepts and write a short summary.", completed: false },
        { skill, title: "Practice " + skill,
            description: "Build a small example and document what you learned.", completed: false }
    ]);
}

function offlineSkills(text) {
    return extractSkills.detectKnownSkills(text);
}

module.exports = { withFallback, offlineQuestions, offlinePlan, offlineSkills };
