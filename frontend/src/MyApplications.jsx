import { Button } from "./ui";
import { api, paths } from "./api";
import { useState } from "react";

import RecordList from "./RecordList";

function MyApplications() {
    const [revision, setRevision] = useState(0);
    const [message, setMessage] = useState("");
    async function update(path, method, body) {
        try {
            await api(paths.applications + "/" + path, { method, body });
            setRevision(n => n + 1);
            setMessage("Application tracker updated.");
            return true;
        } catch (error) {
            setMessage(error.message);
            return false;
        }
    }

    async function addExternal(event) {
        event.preventDefault();
        const form = event.currentTarget;
        if (await update("off-campus", "POST", Object.fromEntries(new FormData(form)))) form.reset();
    }

    return (
      <div className="dashboard-page">
        <h1>My Applications</h1>

        <h2>Add off-campus application</h2>
        <form className="company-form" onSubmit={addExternal}>
          <label>Company <input name="companyName" required maxLength={150} /></label>
          <label>Role <input name="jobRole" required maxLength={150} /></label>
          <Button>Add application</Button>
        </form>
        <p role="status">{message}</p>

        <RecordList url={paths.mine} refresh={revision}>{applications => <div className="company-list">
          {applications.map((app) => (
            <div className="company-card" key={app._id}>
              <h3>{app.company?.name || "Company unavailable"}</h3>
              <p>Role: {app.company?.jobRole}</p>
              <p>{app.source === "off-campus" ? "Off-campus" : "Campus"}</p>
              {app.source === "off-campus" ? <label>Status <select value={app.status}
                onChange={e => update("off-campus/" + app._id, "PATCH", { status: e.target.value })}>
                {["Applied", "Shortlisted", "Selected", "Rejected"].map(s => <option key={s}>{s}</option>)}
              </select></label> : <p>Status: {app.status}</p>}
              {app.source === "campus" && <><h4>Interview Rounds</h4>

              {!app.rounds?.length ? (
                <p>No interview rounds yet.</p>
              ) : (
                app.rounds.map((round) => (
                  <div key={round._id} className="round-card">
                    <p>Round: {round.name}</p>

                    <p>Date: {new Date(round.date).toLocaleDateString()}</p>

                    <p>Result: {round.result}</p>

                    <p>Feedback: {round.feedback || "No feedback yet"}</p>
                  </div>
                ))
              )}
              </>}
              <Button onClick={() => {
                if (window.confirm("Remove this application?")) {
                  update((app.source === "off-campus" ? "off-campus/" : "") + app._id, "DELETE");
                }
              }}>{app.source === "off-campus" ? "Remove" : "Withdraw"}</Button>
            </div>
          ))}
        </div>}</RecordList>
      </div>
    );
}

export default MyApplications;