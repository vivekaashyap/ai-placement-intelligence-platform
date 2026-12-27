import { useEffect, useState } from "react";
import { api, paths } from "./api";
import { Card, Table } from "./ui";

function BarChart({ title, rows }) {
    const max = Math.max(1, ...rows.map(row => row.count));
    return <Card><h2>{title}</h2>{rows.length ? <figure aria-label={title}><ul className="bars">
        {rows.map(({ label, count }) => <li key={label}><span>{label}</span>
            <span className="track" aria-hidden="true"><i style={{ width: (100 * count / max) + "%" }}/></span>
            <strong>{count}</strong></li>)}
    </ul></figure> : <p>No applications yet.</p>}</Card>;
}
export default function Analytics() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        api(paths.analytics, { signal: controller.signal }).then(setData).catch(err => {
            if (!controller.signal.aborted) setError(err.message);
        });
        return () => controller.abort();
    }, []);
    return <><h1>Placement analytics</h1>{error ? <p role="alert">{error}</p> : !data ? <p role="status">Loading analytics…</p> : <>
        <div className="metrics">{[["Applications", data.totalApplications], ["Selected", data.statusCounts.Selected],
            ["Rejected", data.statusCounts.Rejected], ["Selection rate", data.selectionRate + "%"]].map(([name, value]) =>
            <Card key={name}><p>{name}</p><strong>{value}</strong></Card>)}</div>
        <div className="charts"><BarChart title="Status distribution" rows={Object.entries(data.statusCounts).map(([label,count]) => ({ label,count }))}/>
            <BarChart title="Monthly applications (UTC)" rows={data.monthlyCounts.map(({month,count}) => ({ label: month, count }))}/></div>
        <Card><h2>Company performance</h2>{data.companyTrends.length ? <Table label="Company performance" columns={["Company","Applications","Selected"]}>
            {data.companyTrends.map(c => <tr key={c._id}><th scope="row">{c.name}</th><td>{c.applications}</td><td>{c.selected}</td></tr>)}
        </Table> : <p>No company statistics yet.</p>}</Card>
        <Card><h2>Interview rounds</h2>{data.roundStats.length ? <Table label="Round performance" columns={["Round","Passed","Failed","Pending","Pass rate"]}>
            {data.roundStats.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.passed}</td><td>{r.failed}</td><td>{r.pending}</td><td>{r.passRate}%</td></tr>)}
        </Table> : <p>No rounds recorded yet.</p>}</Card>
    </>}</>;
}
