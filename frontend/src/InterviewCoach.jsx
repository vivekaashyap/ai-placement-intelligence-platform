import { Button } from "./ui";
import { api, paths } from "./api";
import { useState } from "react";
import AnswerFeedback from "./AnswerFeedback";

function InterviewCoach() {
    const [jobRole, setJobRole] = useState("");
    const [skillGaps, setSkillGaps] = useState("");
    const [questions, setQuestions] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleGenerate = async (e) => {
        e.preventDefault();

        setLoading(true);
        setMessage("");
        setQuestions([]);

        try {
            const data = await api(
                paths.coach,
                {
                    method: "POST",
                    body: {
                        jobRole,
                        skillGaps: skillGaps
                            .split(",")
                            .map(skill => skill.trim())
                            .filter(Boolean)
                    }
                }
            );

            setQuestions(data.questions);
            if (data.mode === "offline") setMessage("AI unavailable. Showing offline practice questions.");
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-page">
            <h1>AI Interview Coach</h1>
            <p>Submitted text is processed by the configured AI provider (local or cloud).</p>

            <form className="company-form" onSubmit={handleGenerate}>
                <input
                    aria-label="Job Role" placeholder="Job Role"
                    value={jobRole}
                    onChange={e => setJobRole(e.target.value)}
                    maxLength={100}
                    required
                />

                <input
                    aria-label="Skill gaps, e.g. MongoDB, Docker" placeholder="Skill gaps, e.g. MongoDB, Docker"
                    value={skillGaps}
                    onChange={e => setSkillGaps(e.target.value)}
                />

                <Button type="submit" disabled={loading}>
                    {loading ? "Generating..." : "Generate Questions"}
                </Button>
            </form>

            <p role="status">{message}</p>

            {questions.map((item, index) => (
    <div className="company-card" key={index}>
        <h3>
            {index + 1}. {item.type.toUpperCase()}
        </h3>

        <p>{item.question}</p>

        <AnswerFeedback question={item.question} />
    </div>
))}
        </div>
    );
}

export default InterviewCoach;