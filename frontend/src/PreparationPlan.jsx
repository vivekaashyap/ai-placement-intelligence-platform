import { Button } from "./ui";
import { api, paths } from "./api";
import { useEffect, useState } from "react";

function PreparationPlan() {
    const [plan, setPlan] = useState(null);
    const [canGenerate, setCanGenerate] = useState(false);
    const [skillGaps, setSkillGaps] = useState("");
    const [message, setMessage] = useState("Loading...");
    const [loading, setLoading] = useState(false);

    const url = paths.plan;

    useEffect(() => {
        const controller = new AbortController();
        const fetchPlan = async () => {
            try {
                const data = await api(url, { signal: controller.signal });

                setPlan(data);
                setMessage("");
            } catch (error) {
                if (controller.signal.aborted) return;
                setCanGenerate(error.status === 404);
                setMessage(error.status === 404 ? "No preparation plan yet." : error.message);
            }
        };

        fetchPlan();
        return () => controller.abort();
    }, [url]);

    const handleGenerate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");

        try {
            const data = await api(url, {
                method: "POST",
                body: {
                    skillGaps: skillGaps
                        .split(",")
                        .map(skill => skill.trim())
                        .filter(Boolean)
                }
            });

            setPlan(data);
            setMessage(data.mode === "offline" ? "AI unavailable. An offline study plan was created." : "Plan generated successfully");
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleComplete = async (taskId, completed) => {
        setLoading(true);
        setMessage("");

        try {
            const data = await api(`${url}/tasks/${taskId}`, {
                method: "PATCH",
                body: { completed }
            });

            setPlan(data);
            setMessage("Task updated");
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    const changePlan = async (regenerate) => {
        const prompt = regenerate ? "Replace all tasks and reset progress?" : "Delete your preparation plan?";
        if (!window.confirm(prompt)) return;
        setLoading(true);
        setMessage("");
        try {
            const data = await api(regenerate ? url + "/regenerate" : url, {
                method: regenerate ? "POST" : "DELETE"
            });
            setPlan(regenerate ? data : null);
            setCanGenerate(!regenerate);
            setMessage(regenerate ? (data.mode === "offline" ? "Offline plan generated." : "Plan regenerated") : "Plan deleted");
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    const completedCount = plan
        ? plan.tasks.filter(task => task.completed).length
        : 0;

    return (
        <div className="dashboard-page">
            <h1>AI Preparation Plan</h1>
            <p>Submitted text is processed by the configured AI provider (local or cloud).</p>

            <p role="status">{message}</p>

            {!plan && canGenerate && (
                <form className="company-form" onSubmit={handleGenerate}>
                    <input
                        aria-label="Skill gaps, comma-separated" placeholder="MongoDB, Docker"
                        value={skillGaps}
                        onChange={e => setSkillGaps(e.target.value)}
                        required
                    />

                    <Button disabled={loading} type="submit">
                        {loading ? "Generating..." : "Generate Plan"}
                    </Button>
                </form>
            )}

            {plan && (
                <>
                    <Button disabled={loading} onClick={() => changePlan(true)}>Regenerate plan</Button>
                    <Button disabled={loading} onClick={() => changePlan(false)}>Delete plan</Button>
                    <h2>Learning Progress</h2>
                    <p>{completedCount} / {plan.tasks.length} tasks completed</p>

                    <div className="company-list">
                        {plan.tasks.map(task => (
                            <div className="company-card" key={task._id}>
                                <h3>{task.title}</h3>
                                <p>Skill: {task.skill}</p>
                                <p>{task.description}</p>

                                <label>
                                    <input
                                        type="checkbox"
                                        checked={task.completed}
                                        disabled={loading}
                                        onChange={e =>
                                            handleComplete(task._id, e.target.checked)
                                        }
                                    />
                                    Completed
                                </label>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default PreparationPlan;