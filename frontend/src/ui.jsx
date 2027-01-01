import { useEffect, useId, useRef, useLayoutEffect, useState } from "react";

export function Button({ variant = "primary", className = "", ...props }) {
    return <button className={"btn " + variant + " " + className} {...props} />;
}
export function Card({ className = "", ...props }) {
    return <section className={"panel " + className} {...props} />;
}
export function Badge({ children, positive = false }) {
    return <span className={positive ? "badge positive" : "badge"}>{children}</span>;
}
export function Table({ label, columns, children }) {
    return <div className="overflow-x-auto"><table aria-label={label}>
        <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{children}</tbody>
    </table></div>;
}
export function Modal({ title, onClose, children }) {
    const ref = useRef(null);
    const id = useId();
    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); onClose(); }}>
        <div className="flex items-center justify-between gap-4"><h2 id={id}>{title}</h2>
            <Button variant="quiet" type="button" aria-label="Close dialog" onClick={onClose}>×</Button></div>
        {children}
    </dialog>;
}
export function Brand() {
    return <div className="brand"><span className="brand-icon" aria-hidden="true"><i/><i/><i/></span>Untamed Career</div>;
}

export function ThemeToggle() {
    const [dark, setDark] = useState(() => {
        try {
            const saved = localStorage.getItem("untamed-career-theme");
            if (saved) return saved === "dark";
        } catch { /* Use the system preference when storage is unavailable. */ }
        return window.matchMedia("(prefers-color-scheme: dark)").matches;
    });
    useLayoutEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
    }, [dark]);
    function toggle() {
        const next = !dark;
        setDark(next);
        try { localStorage.setItem("untamed-career-theme", next ? "dark" : "light"); } catch { /* Session-only choice. */ }
    }
    return <Button variant="quiet" className="theme-toggle" aria-label="Dark mode" aria-pressed={dark} onClick={toggle} type="button">
        <span aria-hidden="true">{dark ? "☾" : "☼"}</span> {dark ? "Dark" : "Light"}
    </Button>;
}
