import { useState } from "react";
import { api, paths } from "./api";
import { Button, Modal, Table } from "./ui";
import RecordList from "./RecordList";
import EligibilityFields from "./EligibilityFields";
import { companyPayload } from "./companyPayload";

export default function Companies() {
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [revision, setRevision] = useState(0);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    function close() { if (!busy) { setEditing(null); setDeleting(null); setError(""); } }
    async function save(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        const id = deleting?._id || editing?._id;
        try {
            await api(paths.companies + (id ? "/" + id : ""), {
                method: deleting ? "DELETE" : id ? "PUT" : "POST", body: deleting ? undefined : companyPayload(editing)
            });
            setEditing(null); setDeleting(null); setRevision(n => n + 1);
        } catch (err) { setError(err.message); }
        finally { setBusy(false); }
    }
    return <><header className="page-head"><h1>Companies</h1><Button onClick={() => setEditing({})}>+ Add company</Button></header>
        <RecordList url={paths.companies} refresh={revision}>{items => <Table label="Companies" columns={["Company", "Role", "Package", "Deadline", "Actions"]}>
            {items.map(c => <tr key={c._id}><th scope="row">{c.name}</th><td>{c.jobRole}</td><td>{c.package} LPA</td>
                <td>{new Date(c.deadline).toLocaleDateString()}</td><td><div className="actions">
                    <Button variant="quiet" aria-label={"Edit " + c.name} onClick={() => setEditing(c)}>Edit</Button>
                    <Button variant="quiet" aria-label={"Delete " + c.name} onClick={() => setDeleting(c)}>Delete</Button>
                </div></td></tr>)}
        </Table>}</RecordList>
        {(editing || deleting) && <Modal title={deleting ? "Delete company" : editing._id ? "Edit company" : "Add company"} onClose={close}>
            <form onSubmit={save}>
                {deleting ? <p>Delete {deleting.name}?</p> : <>
                    {[["name","Company name","text"],["jobRole","Job role","text"],["package","Package (LPA)","number"],
                        ["deadline","Deadline","date"]].map(([key,label,type]) => <label key={key}>{label}
                        <input type={type} required min={type === "number" ? 0 : undefined} step={type === "number" ? "0.1" : undefined}
                            value={key === "deadline" ? editing.deadline?.slice(0,10) || "" : editing[key] ?? ""}
                            onChange={e => setEditing({ ...editing, [key]: e.target.value })}/>
                    </label>)}
                    <EligibilityFields company={editing} onChange={setEditing}/>
                </>}
                {error && <p role="alert">{error}</p>}
                <div className="actions"><Button disabled={busy}>{busy ? "Saving…" : deleting ? "Delete" : "Save company"}</Button>
                    <Button variant="quiet" type="button" onClick={close}>Cancel</Button></div>
            </form>
        </Modal>}
    </>;
}
