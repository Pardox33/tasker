import { clearSession, getToken } from "../utils/auth";

// Address of the Spring Boot backend (change it in the .env file).
// An EMPTY value ("") means "same address as the page": used by the Docker image, where
// nginx forwards /api to the backend.
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
    constructor(message, status, errors) {
        super(message);
        this.status = status; // HTTP status (0 = server not reachable)
        this.errors = errors || {}; // { field: message } for validation errors (400)
    }
}

async function request(method, path, body) {
    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError(`Cannot reach the server (${BASE_URL}). Is the backend running?`, 0);
    }

    if (response.status === 204) return null; // success without body

    let data = null;
    try {
        data = await response.json();
    } catch {
        // no JSON body (for example the 401 sent by Spring Security)
    }

    if (!response.ok) {
        // expired or invalid token on a protected route: back to the sign in page
        if (response.status === 401 && token && !path.startsWith("/api/auth/")) {
            clearSession();
            window.location.assign("/signin");
        }
        throw new ApiError(
            data?.message || `Request failed (${response.status})`,
            response.status,
            data?.errors,
        );
    }
    return data;
}

// One function per route of the backend
export const api = {
    auth: {
        register: (body) => request("POST", "/api/auth/register", body),
        login: (body) => request("POST", "/api/auth/login", body),
    },
    users: {
        me: () => request("GET", "/api/users/me"),
        update: (body) => request("PUT", "/api/users/me", body),
        changePassword: (body) => request("PUT", "/api/users/me/password", body),
    },
    boards: {
        list: () => request("GET", "/api/boards"),
        create: (name) => request("POST", "/api/boards", { name }),
        get: (id) => request("GET", `/api/boards/${id}`),
        rename: (id, name) => request("PUT", `/api/boards/${id}`, { name }),
        remove: (id) => request("DELETE", `/api/boards/${id}`),
        clear: (id) => request("DELETE", `/api/boards/${id}/columns`),
        addColumn: (id, title) => request("POST", `/api/boards/${id}/columns`, { title }),
        reorderColumns: (id, columnIds) =>
            request("PUT", `/api/boards/${id}/columns/order`, { columnIds }),
    },
    columns: {
        rename: (id, title) => request("PUT", `/api/columns/${id}`, { title }),
        remove: (id) => request("DELETE", `/api/columns/${id}`),
        addTask: (columnId, task) => request("POST", `/api/columns/${columnId}/tasks`, task),
    },
    tasks: {
        update: (id, task) => request("PUT", `/api/tasks/${id}`, task),
        move: (id, columnId, position) =>
            request("PUT", `/api/tasks/${id}/move`, { columnId, position }),
        remove: (id) => request("DELETE", `/api/tasks/${id}`),
        addComment: (id, text) => request("POST", `/api/tasks/${id}/comments`, { text }),
    },
    comments: {
        remove: (id) => request("DELETE", `/api/comments/${id}`),
    },
    labels: {
        list: () => request("GET", "/api/labels"),
        create: (name, color) => request("POST", "/api/labels", { name, color }),
        remove: (id) => request("DELETE", `/api/labels/${id}`),
    },
    dashboard: {
        get: (boardId) =>
            request("GET", boardId ? `/api/dashboard?boardId=${boardId}` : "/api/dashboard"),
    },
};
