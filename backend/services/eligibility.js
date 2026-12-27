// Shared by the opportunity list and the write path. Missing legacy criteria are unrestricted.
function eligibilityReason(company, profile) {
    if (company.deadline < new Date()) return "Application deadline passed";
    if (!profile) {
        const restricted = company.minCgpa != null || company.batch != null ||
            company.maxBacklogs != null || company.allowedBranches?.length;
        return restricted ? "Complete your student profile to check eligibility" : null;
    }
    if (company.minCgpa != null && profile.cgpa < company.minCgpa) return "Minimum CGPA is " + company.minCgpa;
    if (company.allowedBranches?.length && !company.allowedBranches.includes(profile.branch)) {
        return "Allowed branches: " + company.allowedBranches.join(", ");
    }
    if (company.batch != null && profile.batch !== company.batch) return "Required batch is " + company.batch;
    if (company.maxBacklogs != null && profile.activeBacklogs > company.maxBacklogs) {
        return "Maximum active backlogs: " + company.maxBacklogs;
    }
    return null;
}

module.exports = eligibilityReason;
