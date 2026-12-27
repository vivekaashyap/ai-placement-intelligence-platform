import { Button } from "./ui";
import { api, paths } from "./api";
import { useEffect, useState } from "react";

const fields = [
    ["name", "Name"], ["rollNumber", "Roll number"], ["branch", "Branch"],
    ["batch", "Graduation batch", 1900, 9999], ["cgpa", "CGPA", 0, 10], ["activeBacklogs", "Active backlogs", 0],
    ["skills", "Skills (comma-separated)"]
];

export default function Profile() {
    const [profile, setProfile] = useState(null);
    const [editing, setEditing] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [saving, setSaving] = useState(false);
    const [savedProfile, setSavedProfile] = useState(null);
    const [message, setMessage] = useState("Loading profile...");
    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const saved = await api(paths.profile, { signal: controller.signal });
                setSavedProfile(saved);
                setEditing(!saved);
                setProfile({ ...saved, skills: saved?.skills?.join(", ") || "" });
                setMessage("");
            } catch (error) {
                if (!controller.signal.aborted) setMessage(error.message);
            }
        }
        load();
        return () => controller.abort();
    }, [attempt]);
    async function save(e) {
        e.preventDefault();
        setSaving(true);
        try {
            const saved = await api(paths.profile, { method: "PUT",
                body: { ...profile, skills: profile.skills.split(",").map(s => s.trim()).filter(Boolean) } });
            setSavedProfile(saved);
            setProfile({ ...saved, skills: saved.skills.join(", ") });
            setEditing(false);
            setMessage("Profile saved.");
        } catch (error) { setMessage(error.message); } finally { setSaving(false); }
    }
    return <section className="dashboard-page"><h1>My Profile</h1>
        <p role="status">{message}</p>
        {!profile && message !== "Loading profile..." && <Button variant="quiet" onClick={() => {
            setMessage("Loading profile..."); setAttempt(n => n + 1);
        }}>Retry</Button>}
        {savedProfile && !editing && <section className="panel profile-card"><h2>{savedProfile.name}</h2>
            <dl>{fields.slice(1).map(([key,label]) => <div key={key}><dt>{label.replace(" (comma-separated)", "")}</dt>
                <dd>{key === "skills" ? savedProfile.skills.join(", ") || "None listed" : savedProfile[key]}</dd></div>)}</dl>
            <Button onClick={() => { setMessage(""); setEditing(true); }}>Edit profile</Button></section>}
        {profile && editing && <form className="company-form" onSubmit={save}>
            {fields.map(([key, label, min, max]) => <label key={key}>{label}
                <input required={key !== "skills"} type={min === undefined ? "text" : "number"}
                    min={min} max={max} step={key === "cgpa" ? "any" : 1} value={profile[key] ?? ""}
                    onChange={e => setProfile({ ...profile, [key]: e.target.value })} />
            </label>)}
            <Button disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
            {savedProfile && <Button disabled={saving} type="button" variant="quiet" onClick={() => {
                setProfile({ ...savedProfile, skills: savedProfile.skills.join(", ") }); setEditing(false); setMessage("");
            }}>Cancel</Button>}
        </form>}
    </section>;
}
