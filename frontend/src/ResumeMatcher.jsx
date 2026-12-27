import { Button } from "./ui";
import { api, paths } from "./api";
import { useState } from "react";

function ResumeMatcher() {
    const [resumeText, setResumeText] = useState("");
    const [jobDescription, setJobDescription] = useState("");
    const [consent, setConsent] = useState(false);
    const [result, setResult] = useState(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleMatch = async (e) => {
        e.preventDefault();

        if (!consent) return;

        setLoading(true);
        setMessage("");
        setResult(null);

        try {
            const data = await api(
                paths.matcher,
                {
                    method: "POST",
                    body: {
                        resumeText,
                        jobDescription,
                        consent
                    }
                }
            );

            setResult(data);
            if (data.mode === "offline") setMessage("AI unavailable. Matching uses a limited list of known skills.");

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-page">
            <h1>AI Resume Matcher</h1>

            <p>Use skill-related text only. Remove personal details.</p>

            <form className="company-form" onSubmit={handleMatch}>
                <label htmlFor="resume-text">Resume Text</label>
                <textarea id="resume-text"
                    value={resumeText}
                    onChange={e => setResumeText(e.target.value)}
                    maxLength={12000}
                    rows={6}
                    required
                />

                <label htmlFor="job-description">Job Description</label>
                <textarea id="job-description"
                    value={jobDescription}
                    onChange={e => setJobDescription(e.target.value)}
                    maxLength={12000}
                    rows={6}
                    required
                />

                <label>
                    <input
                        type="checkbox"
                        checked={consent}
                        onChange={e => setConsent(e.target.checked)}
                        required
                    />
                    {" "}I consent to processing this text by the configured AI provider (local or cloud).
                </label>

                <Button type="submit" disabled={loading || !consent}>
                    {loading ? "Analyzing..." : "Check Match"}
                </Button>
            </form>

            <p role="status">{message}</p>

            {result && (
                <section>
                    <h2>
                        Skill Match Score: {result.score == null
                            ? "Unavailable"
                            : `${result.score}%`}
                    </h2>

                    <h3>Matched Skills</h3>
                    {!result.matchedSkills.length && <p>None identified.</p>}
                    {result.matchedSkills.map(skill => (
                        <div className="company-card" key={skill.name}>
                            <strong>{skill.name}</strong>
                            <p>Resume: {skill.resumeEvidence}</p>
                            <p>JD: {skill.jobEvidence}</p>
                        </div>
                    ))}

                    <h3>Missing Skills</h3>
                    {!result.missingSkills.length && <p>None identified.</p>}
                    {result.missingSkills.map(skill => (
                        <div className="company-card" key={skill.name}>
                            <strong>{skill.name}</strong>
                            <p>JD: {skill.jobEvidence}</p>
                        </div>
                    ))}
                </section>
            )}
        </div>
    );
}

export default ResumeMatcher;