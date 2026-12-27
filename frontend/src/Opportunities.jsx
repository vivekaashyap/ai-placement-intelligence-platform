import { useState } from "react";
import RecordList from "./RecordList";
import { api, paths } from "./api";
import { Badge, Button, Card } from "./ui";

export default function Opportunities() {
    const [revision, setRevision] = useState(0);
    const [busy, setBusy] = useState(null);
    const [message, setMessage] = useState("");
    async function apply(company) {
        setBusy(company._id);
        try {
            await api(paths.applications, { method: "POST", body: { companyId: company._id } });
            setMessage("Application submitted to " + company.name + ".");
        } catch (error) { setMessage(error.message); }
        finally { setBusy(null); setRevision(n => n + 1); }
    }
    return <><h1>Opportunities</h1><p role="status">{message}</p>
        <RecordList url={paths.companies} refresh={revision}>{items => <div className="company-list">
            {items.map(company => <Card key={company._id}>
                <Badge positive={company.eligible}>{company.eligible ? "Eligible" : "Not eligible"}</Badge>
                <h2>{company.name}</h2><p>{company.jobRole}</p>
                <dl><dt>Package</dt><dd>{company.package} LPA</dd><dt>Deadline</dt>
                    <dd>{new Date(company.deadline).toLocaleDateString()}</dd></dl>
                {company.reason && <p>{company.reason}</p>}
                <Button disabled={!!busy || !company.eligible || company.alreadyApplied} onClick={() => apply(company)}>
                    {busy === company._id ? "Submitting…" : company.alreadyApplied ? "Already applied" : "Apply"}
                </Button>
            </Card>)}</div>}</RecordList></>;
}
