const root = (import.meta.env.VITE_API_BASE || "/api").replace(/\/$/, "");
export const paths = {
    me: "/auth/me", login: "/auth/login", register: "/auth/register", logout: "/auth/logout",
    companies: "/companies", applications: "/applications", mine: "/applications/my", profile: "/profile",
    analytics: "/analytics", plan: "/preparation-plan", matcher: "/resume/match",
    coach: "/interview-coach/questions", feedback: "/answer-feedback"
};

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

// Keep the response headers available for paginated lists.
export async function request(path, { body, method = "GET", signal } = {}) {
    // The deployed UI and cookie-authenticated API share an origin on every device.
    const endpoint = new URL(root + path, window.location.origin);
    if (endpoint.origin !== window.location.origin) {
        throw new ApiError("The API must use the same origin as this workspace. Check VITE_API_BASE.", 0);
    }
    let response;
    try {
        response = await fetch(endpoint, {
            method, signal, credentials: "same-origin",
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    } catch (error) {
        if (error.name === "AbortError") throw error;
        throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
    }
    if (!response.ok) {
        const details = await response.json().catch(() => null);
        if (response.status === 401 && ![paths.login, paths.me, paths.register].includes(path)) {
            window.dispatchEvent(new Event("session-expired"));
        }
        throw new ApiError(details?.message || "Request failed (" + response.status + ").", response.status);
    }
    return response;
}

export async function api(path, options) {
    const response = await request(path, options);
    return response.status === 204 ? null : response.json();
}
