import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, paths } from "./api";
import { Brand, Button, ThemeToggle } from "./ui";

export default function AuthPage({ register, onLogin, notice }) {
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [role, setRole] = useState("student");
    const navigate = useNavigate();
    async function submit(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setMessage("");
        try {
            const result = await api(register ? paths.register : paths.login, { method: "POST", body: fields });
            if (register) navigate("/login", { replace: true, state: { notice: "Account created. Sign in to continue." } });
            else onLogin(result.role);
        } catch (error) { setMessage(error.message); }
        finally { setBusy(false); }
    }
    return <main className="auth-wrap">
        <section className="auth-art"><div className="page-head"><Brand/><ThemeToggle/></div>
            <div className="contours" aria-hidden="true">{Array.from({length: 16}, (_, i) =>
                <i key={i} style={{ "--i": i }}/>)}</div>
            <div className="auth-caption"><span className="caption-rule"/>
                <h2>Your placement<br/><em>workspace.</em></h2>
                <p>Track applications, explore opportunities, and prepare for interviews.</p>
            </div>
        </section>
        <section className="auth-side"><form className="auth-form" onSubmit={submit}>
            <h1>{register ? "Create an account" : "Welcome back"}</h1>
            <p>{register ? "Register for a student workspace." : "Sign in to your placement workspace."}</p>
            {!register && <fieldset className="role-picker" disabled={busy}>
                <legend>Sign in as</legend>
                {["student", "admin"].map(value => <label key={value}>
                    <input type="radio" name="role" value={value} checked={role === value}
                        onChange={() => { setRole(value); setMessage(""); }}/>
                    {value === "admin" ? "Admin" : "Student"}
                </label>)}
            </fieldset>}
            {!register && role === "admin" && <p>Use your authorized placement staff account.</p>}
            <label>Email address<input type="email" name="email" placeholder="you@example.com" autoComplete="username" required/></label>
            <label>Password<input type="password" name="password" placeholder={register ? "At least 8 characters" : "Enter your password"}
                autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required/></label>
            <Button disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"} <span aria-hidden="true">→</span></Button>
            {(message || notice) && <p role="status">{message || notice}</p>}
            {(register || role === "student") && <p className="auth-switch">{register ? "Already registered? " : "New to Placement Tracker? "}
                <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create a student account"}</Link></p>}
        </form></section>
    </main>;
}
