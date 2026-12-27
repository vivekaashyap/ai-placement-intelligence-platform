import { useState } from "react";
import { api, paths } from "./api";
import RecordList from "./RecordList";
import RoundManager from "./RoundManager";
import { Badge, Card } from "./ui";

export default function AdminApplications() {
    const [revision, setRevision] = useState(0);
    const [message, setMessage] = useState("");
    async function changeStatus(id, status) {
        try {
            await api(paths.applications + "/" + id + "/status", { method: "PATCH", body: { status } });
            setMessage("Application updated."); setRevision(n => n + 1);
        } catch (error) { setMessage(error.message); }
    }
    return <><h1>Applications</h1><p role="status">{message}</p>
        <RecordList url={paths.applications} refresh={revision}>{items => <div className="company-list">{items.map(app =>
            <Card key={app._id}><Badge positive={app.status === "Selected"}>{app.status}</Badge>
                <h2>{app.company?.name || "Company unavailable"}</h2><p>{app.user?.email || "Student unavailable"}</p>
                <label>Application status<select value={app.status} onChange={e => changeStatus(app._id, e.target.value)}>
                    {["Applied","Shortlisted","Selected","Rejected"].map(s => <option key={s}>{s}</option>)}
                </select></label>
                <details><summary>Interview rounds ({app.rounds?.length || 0})</summary>
                    <RoundManager application={app} onUpdated={() => setRevision(n => n + 1)}/>
                </details>
            </Card>)}</div>}</RecordList>
    </>;
}
