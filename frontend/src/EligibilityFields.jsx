export default function EligibilityFields({ company, onChange }) {
    const fields = [["minCgpa", "Minimum CGPA", 0, 10], ["batch", "Graduation batch", 1900, 9999],
        ["maxBacklogs", "Maximum active backlogs", 0], ["allowedBranches", "Allowed branches (comma-separated)"]];
    return <fieldset><legend>Eligibility (optional)</legend>
        {fields.map(([key, label, min, max]) => <label key={key}>{label}
            <input type={min === undefined ? "text" : "number"} min={min} max={max}
                step={key === "minCgpa" ? "any" : 1} value={company[key] ?? ""}
                onChange={e => onChange({ ...company, [key]: e.target.value })} />
        </label>)}
    </fieldset>;
}
