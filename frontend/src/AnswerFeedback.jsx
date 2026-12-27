import { Button } from "./ui";
import { api, paths } from "./api";
import { useState } from "react";

function AnswerFeedback({ question }) {
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setFeedback(null);
        setMessage("");

        try {
            const data = await api(
                paths.feedback,
                {
                    method: "POST",
                    body: { question, answer }
                }
            );

            setFeedback(data.feedback);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <form onSubmit={handleSubmit}>
                <textarea
                    aria-label="Write your answer here" placeholder="Write your answer here"
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    maxLength={4000}
                    rows={5}
                    required
                />

                <Button type="submit" disabled={loading}>
                    {loading ? "Analyzing..." : "Get Feedback"}
                </Button>
            </form>

            <p role="status">{message}</p>

            {feedback && (
                <div>
                    <h4>AI Feedback</h4>
                    <p>Correctness: {feedback.correctness}</p>
                    <p>Clarity: {feedback.clarity}</p>

                    <h4>Improvements</h4>
                    <ul>
                        {feedback.improvements.map((item, index) => (
                            <li key={index}>{item}</li>
                        ))}
                    </ul>

                    <h4>Sample Answer</h4>
                    <p>{feedback.sampleAnswer}</p>
                </div>
            )}
        </div>
    );
}

export default AnswerFeedback;