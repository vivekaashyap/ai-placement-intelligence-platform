import { Button } from "./ui";
import { request, paths } from "./api";
import { useEffect, useState } from "react";

const statuses = ["Applied", "Shortlisted", "Selected", "Rejected"];

export default function RecordList({ url, refresh = 0, children }) {
    const [q, setQuery] = useState("");
    const [filter, setFilter] = useState("");
    const [source, setSource] = useState("");
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState(null);
    const companies = url === paths.companies;
    const personal = url.endsWith("/my");
    const params = new URLSearchParams({ q, page, limit: 10 });
    if (filter) params.set(companies ? "availability" : "status", filter);
    if (source) params.set("source", source);
    const endpoint = url + "?" + params;
    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const response = await request(endpoint, { signal: controller.signal });
                const total = Number(response.headers.get("X-Total-Count"));
                const pages = Math.max(1, Math.ceil(total / 10));
                const items = await response.json();
                if (controller.signal.aborted) return;
                if (page > pages) setPage(pages);
                else setResult({ endpoint, refresh, items, pages, total });
            } catch (err) {
                if (!controller.signal.aborted) setResult({ endpoint, refresh, error: err.message });
            }
        }
        load();
        return () => controller.abort();
    }, [endpoint, page, refresh, retry]);
    const current = result?.endpoint === endpoint && result.refresh === refresh ? result : null;

    return <section>
        <div className="list-controls">
            <label>Search <input type="search" maxLength={100} value={q}
                placeholder={companies || personal ? "Company or role" : "Company, role or student email"}
                onChange={e => { setQuery(e.target.value); setPage(1); }} /></label>
            <label>{companies ? "Availability" : "Status"} <select value={filter}
                onChange={e => { setFilter(e.target.value); setPage(1); }}>
                <option value="">All</option>
                {(companies ? ["open", "closed"] : statuses).map(value => <option key={value}>{value}</option>)}
            </select></label>
            {personal && <label>Source <select value={source} onChange={e => { setSource(e.target.value); setPage(1); }}>
                <option value="">All</option><option value="campus">Campus</option><option value="off-campus">Off-campus</option>
            </select></label>}
        </div>
        {!current ? <p role="status">Loading...</p> : current.error ? <div role="alert" className="feedback">{current.error} <Button variant="quiet" onClick={() => { setResult(null); setRetry(n => n + 1); }}>Retry</Button></div> : <>
            <p role="status">{current.total ? current.total + " results" : "No matching results"}</p>
            {current.total > 0 && children(current.items)}
            {current.pages > 1 && <nav aria-label="Result pages">
                <Button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <span>Page {page} of {current.pages}</span>
                <Button disabled={page === current.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </nav>}
        </>}
    </section>;
}
