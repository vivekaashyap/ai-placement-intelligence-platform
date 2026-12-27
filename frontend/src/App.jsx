import { useEffect, useState } from "react";
import { HashRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { api, paths } from "./api";
import { Brand, Button, ThemeToggle } from "./ui";
import AuthPage from "./AuthPage";
import Opportunities from "./Opportunities";
import Companies from "./Companies";
import AdminApplications from "./AdminApplications";
import Analytics from "./AnalyticsDashboard";
import Profile from "./Profile";
import MyApplications from "./MyApplications";
import ResumeMatcher from "./ResumeMatcher";
import InterviewCoach from "./InterviewCoach";
import PreparationPlan from "./PreparationPlan";

const pages = {
    student: [
        ["dashboard", "Dashboard", Dashboard], ["opportunities", "Opportunities", Opportunities], ["applications", "My applications", MyApplications],
        ["profile", "My Profile", Profile], ["resume", "Resume matcher", ResumeMatcher],
        ["interview", "Interview coach", InterviewCoach], ["plan", "Preparation plan", PreparationPlan]
    ],
    admin: [["dashboard", "Dashboard", Dashboard], ["companies", "Companies", Companies], ["applications", "Applications", AdminApplications],
        ["analytics", "Analytics", Analytics]]
};
function home(role) { return role ? "/" + role + "/" + pages[role][0][0] : "/login"; }

function Landing() {
    return <main className="landing"><header><Brand/><div className="actions"><ThemeToggle/><Link to="/login">Sign in</Link></div></header>
        <section className="landing-hero"><div><h1>Your placement<br/><em>workspace.</em></h1>
            <p>Find campus openings, track applications, and prepare for your next interview.</p>
            <div className="actions"><Link className="btn" to="/login">Sign in</Link>
                <Link className="btn quiet" to="/register">Create a student account</Link></div></div>
            <div className="contours" aria-hidden="true">{Array.from({ length: 16 }, (_, i) =>
                <i key={i} style={{ "--i": i }}/>)}</div></section></main>;
}

function Dashboard() {
    const role = useLocation().pathname.split("/")[1];
    return <><h1>{role === "admin" ? "Admin dashboard" : "Student dashboard"}</h1>
        <div className="company-list">{pages[role].slice(1).map(([path,label]) =>
            <Link className="panel dashboard-link" key={path} to={"/" + role + "/" + path}>
                {label}<span aria-hidden="true"> →</span>
            </Link>)}</div></>;
}

function Workspace({ role, logout }) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const location = useLocation();
    const title = pages[role].find(([path]) => location.pathname.endsWith("/" + path))?.[1] || "Workspace";
    useEffect(() => { document.title = title + " · Placement Tracker"; }, [title]);
    return <div className="shell">
        <a className="skip" href="#content" onClick={e => { e.preventDefault(); document.getElementById("content").focus(); }}>Skip to content</a>
        <aside><Brand/><Button className="menu-toggle" variant="quiet" aria-expanded={open} aria-controls="sidebar-links"
            onClick={() => setOpen(!open)}>Menu</Button>
            <div id="sidebar-links" className={open ? "sidebar-links expanded" : "sidebar-links"}>
                <p className="workspace-label">{role} workspace</p>
                <nav aria-label="Workspace">{pages[role].map(([path, label], index) =>
                    <NavLink key={path} to={"/" + role + "/" + path} onClick={() => setOpen(false)}>
                        <span className="nav-icon" aria-hidden="true">{["▦","▤","◉","▧","◇","☷","✦"][index]}</span>{label}
                    </NavLink>)}</nav>
                <Button variant="quiet" onClick={async () => {
                    try { await logout(); } catch (err) { setError(err.message); }
                }}>Sign out</Button>{error && <p role="alert">{error}</p>}
            </div>
        </aside>
        <main id="content" tabIndex={-1}><div className="workspace-top"><div className="breadcrumb">Workspace <span>/</span> {title}</div>
            <ThemeToggle/><details className="avatar-menu" key={location.pathname}><summary aria-label="Account menu">{role === "admin" ? "AD" : "ST"}</summary>
                <div>{role === "student" && <Link to="/student/profile" onClick={e => e.currentTarget.closest("details").removeAttribute("open")}>My Profile</Link>}
                    <Button variant="quiet" onClick={async () => {
                        try { await logout(); } catch (err) { setError(err.message); }
                    }}>Sign out</Button></div></details></div><Outlet/></main>
    </div>;
}
function SessionRoutes() {
    const [session, setSession] = useState({ loading: true });
    const [attempt, setAttempt] = useState(0);
    const location = useLocation();
    useEffect(() => {
        const controller = new AbortController();
        sessionStorage.removeItem("token");
        function expired() { setSession({ role: null, notice: "Your session expired. Sign in again." }); }
        window.addEventListener("session-expired", expired);
        api(paths.me, { signal: controller.signal }).then(user => setSession({ role: user.role })).catch(error => {
            if (!controller.signal.aborted) setSession(error.status === 401 ? { role: null } : { error: error.message });
        });
        return () => { controller.abort(); window.removeEventListener("session-expired", expired); };
    }, [attempt]);
    useEffect(() => {
        if (!session.role) document.title = (location.pathname === "/" ? "Welcome" : location.pathname === "/register" ? "Create account" : "Sign in") + " · Placement Tracker";
    }, [location.pathname, session.role]);
    if (session.loading) return <p className="state" role="status">Checking session…</p>;
    if (session.error) return <div className="state" role="alert">{session.error} <Button onClick={() => {
        setSession({ loading: true }); setAttempt(n => n + 1);
    }}>Retry</Button></div>;
    const role = Object.hasOwn(pages, session.role) ? session.role : null;
    const logout = async () => { await api(paths.logout, { method: "POST" }); setSession({ role: null }); };
    return <Routes>
        <Route path="/" element={role ? <Navigate replace to={home(role)}/> : <Landing/>}/>
        {["login", "register"].map(path => <Route key={path} path={path} element={role
            ? <Navigate replace to={location.state?.from?.startsWith("/" + role + "/") ? location.state.from : home(role)}/>
            : <AuthPage key={path} register={path === "register"} onLogin={role => setSession({ role })}
                notice={location.state?.notice || session.notice}/>}/>)}
        {Object.entries(pages).map(([group, links]) => <Route key={group} path={group} element={role === group
            ? <Workspace role={role} logout={logout}/>
            : <Navigate replace to={home(role)} state={{ from: location.pathname }}/>}>
            <Route index element={<Navigate replace to={home(role)}/>}/>
            {links.map(([path, , Page]) => <Route key={path} path={path} element={<Page/>}/>)}
        </Route>)}
        <Route path="*" element={<Navigate replace to={home(role)}/>}/>
    </Routes>;
}
export default function App() {
    // Hash routes also support direct links under the backend's static /dashboard mount.
    return <HashRouter><SessionRoutes/></HashRouter>;
}
