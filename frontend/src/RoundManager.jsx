import { Button } from "./ui";
import { api, paths } from "./api";
import { useState } from "react";

function RoundManager({ application, onUpdated }) {
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRoundSubmit = async (e, roundId = null) => {
        e.preventDefault();

        const form = e.currentTarget;
        const formData = new FormData(form);
        const url = roundId
            ? `${paths.applications}/${application._id}/rounds/${roundId}`
            : `${paths.applications}/${application._id}/rounds`;

        const body = roundId
            ? {
                result: formData.get("result"),
                feedback: formData.get("feedback")
            }
            : {
                name: formData.get("name"),
                date: formData.get("date"),
                result: "Pending",
                feedback: ""
            };

        setLoading(true);
        setMessage("");

        try {
            const data = await api(url, {
                method: roundId ? "PATCH" : "POST",
                body
            });

            onUpdated(data);

            if (!roundId) {
                form.reset();
            }

            setMessage(
                roundId ? "Round updated" : "Round added"
            );

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h4>Interview Rounds</h4>

            {application.rounds?.map(round => (
                <form
                    key={`${round._id}-${round.result}-${round.feedback}`}
                    onSubmit={e => handleRoundSubmit(e, round._id)}
                >
                    <p>
                        {round.name} — {new Date(round.date).toLocaleDateString()}
                    </p>

                    <select aria-label="Round result" name="result" defaultValue={round.result}>
                        <option value="Pending">Pending</option>
                        <option value="Passed">Passed</option>
                        <option value="Failed">Failed</option>
                    </select>

                    <textarea
                        aria-label="Round feedback" name="feedback"
                        defaultValue={round.feedback || ""}
                        placeholder="Round feedback"
                        maxLength={2000}
                    />

                    <Button disabled={loading} type="submit">
                        Update Round
                    </Button>
                </form>
            ))}

            <h4>Add New Round</h4>

            <form onSubmit={e => handleRoundSubmit(e)}>
                <input
                    aria-label="Round name" name="name"
                    placeholder="Technical Round"
                    maxLength={100}
                    required
                />

                <input aria-label="Round date" name="date" type="date" required />

                <Button disabled={loading} type="submit">
                    Add Round
                </Button>
            </form>

            <p role="status">{message}</p>
        </div>
    );
}

export default RoundManager;