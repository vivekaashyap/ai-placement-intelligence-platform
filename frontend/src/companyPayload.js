export function companyPayload(company) {
    return {
        name: company.name, jobRole: company.jobRole, package: Number(company.package), deadline: company.deadline,
        minCgpa: company.minCgpa === "" ? null : company.minCgpa,
        maxBacklogs: company.maxBacklogs === "" ? null : company.maxBacklogs,
        batch: company.batch === "" ? null : company.batch,
        allowedBranches: String(company.allowedBranches || "").split(",").map(s => s.trim()).filter(Boolean)
    };
}
