import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi, describe, it, expect, beforeEach } from "vitest";
import App from "../App";
import { useDragDropDnd } from "../dnd/useDragDropDnd";

// The backend is replaced by a small in-memory fake that returns the same JSON shapes as the real API.
let db;
let calls;

const reset = () => {
    db = {
        next: 100,
        user: { id: 1, name: "Nadia", email: "nadia@test.com" },
        labels: [],
        boards: [
            {
                id: 1,
                name: "Projet integration",
                columns: [
                    { id: 1, title: "To do", tasks: [] },
                    {
                        id: 2,
                        title: "Done",
                        tasks: [
                            {
                                id: 50, title: "Old task", description: "", priority: "High",
                                deadline: "2020-01-01", labelIds: [],
                                subtasks: [{ id: 1, text: "a", done: true }, { id: 2, text: "b", done: false }],
                                comments: [],
                            },
                        ],
                    },
                ],
            },
        ],
    };
    calls = [];
};

const findTask = (id) => {
    for (const b of db.boards) for (const c of b.columns) for (const t of c.tasks) if (t.id === id) return [t, c];
    return null;
};

function route(method, path, body) {
    let m;
    if (path === "/api/auth/login") return [200, { token: "tok", user: db.user }];
    if (path === "/api/users/me" && method === "GET") return [200, db.user];
    if (path === "/api/boards" && method === "GET") {
        return [200, db.boards.map((b) => ({
            id: b.id, name: b.name, columnCount: b.columns.length,
            taskCount: b.columns.reduce((n, c) => n + c.tasks.length, 0),
        }))];
    }
    if ((m = path.match(/^\/api\/boards\/(\d+)$/)) && method === "GET") {
        const b = db.boards.find((x) => x.id === Number(m[1]));
        return b ? [200, b] : [404, { message: "Board not found" }];
    }
    if ((m = path.match(/^\/api\/boards\/(\d+)\/columns$/)) && method === "POST") {
        const b = db.boards.find((x) => x.id === Number(m[1]));
        const c = { id: db.next++, title: body.title, tasks: [] };
        b.columns.push(c);
        return [201, c];
    }
    if ((m = path.match(/^\/api\/columns\/(\d+)\/tasks$/)) && method === "POST") {
        const c = db.boards[0].columns.find((x) => x.id === Number(m[1]));
        const t = { id: db.next++, ...body, comments: [], subtasks: body.subtasks.map((s) => ({ id: db.next++, ...s })) };
        c.tasks.push(t);
        return [201, t];
    }
    if ((m = path.match(/^\/api\/tasks\/(\d+)\/comments$/))) {
        const [t] = findTask(Number(m[1]));
        const c = { id: db.next++, author: db.user.name, text: body.text, createdAt: new Date().toISOString() };
        t.comments.push(c);
        return [201, c];
    }
    if (path === "/api/labels" && method === "GET") return [200, db.labels];
    if (path.startsWith("/api/dashboard")) {
        return [200, {
            total: 1, done: 1, progress: 100,
            perColumn: [{ label: "Done", value: 1 }],
            perPriority: [{ label: "High", value: 1 }],
            overdue: [], thisWeek: [],
        }];
    }
    return [404, { message: `no route ${method} ${path}` }];
}

beforeEach(() => {
    reset();
    globalThis.fetch = vi.fn(async (url, opts = {}) => {
        const path = url.replace("http://localhost:8080", "");
        const method = opts.method || "GET";
        const body = opts.body ? JSON.parse(opts.body) : undefined;
        calls.push([method, path, body, opts.headers]);
        if (!path.startsWith("/api/auth/") && !opts.headers?.Authorization) {
            return { ok: false, status: 401, json: async () => { throw new Error("no body"); } };
        }
        const [status, data] = route(method, path, body);
        return { ok: status < 400, status, json: async () => structuredClone(data) };
    });
});

const openAt = (url) =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <App />
        </MemoryRouter>,
    );

describe("front + API", () => {
    it("redirects to the sign in page without a token", async () => {
        openAt("/boards");
        expect(await screen.findByRole("heading", { name: "Sign in" })).toBeTruthy();
    });

    it("signs in, keeps the token and lists the boards", async () => {
        const user = userEvent.setup();
        openAt("/signin");
        await user.type(screen.getByLabelText("Email"), "nadia@test.com");
        await user.type(screen.getByLabelText("Password"), "secret123");
        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(await screen.findByText("Projet integration")).toBeTruthy();
        expect(localStorage.getItem("token")).toBe("tok");
        expect(calls.find((c) => c[1] === "/api/boards")[3].Authorization).toBe("Bearer tok");
        expect(screen.getByText("2 column(s) · 1 task(s)")).toBeTruthy();
    });

    it("shows a message when the server is unreachable", async () => {
        globalThis.fetch = vi.fn(async () => { throw new TypeError("fail"); });
        const user = userEvent.setup();
        openAt("/signin");
        await user.type(screen.getByLabelText("Email"), "nadia@test.com");
        await user.type(screen.getByLabelText("Password"), "secret123");
        await user.click(screen.getByRole("button", { name: "Sign in" }));
        expect(await screen.findByText(/Cannot reach the server/)).toBeTruthy();
    });

    it("a task in a Done column is never shown as overdue", async () => {
        localStorage.setItem("token", "tok");
        openAt("/board/1");
        expect(await screen.findByText("Old task")).toBeTruthy();
        expect(screen.queryByText("Overdue")).toBeNull();
    });

    it("board: flags a late task, adds a column, creates a task and a comment", async () => {
        localStorage.setItem("token", "tok");
        db.boards[0].columns[0].tasks.push({
            id: 60, title: "Late task", description: "", priority: "Low", deadline: "2020-01-01",
            labelIds: [], subtasks: [], comments: [],
        });
        const user = userEvent.setup();
        openAt("/board/1");
        expect(await screen.findByText("Late task")).toBeTruthy();
        expect(screen.getAllByText("Overdue").length).toBe(1);

        await user.click(screen.getByRole("button", { name: /Add Column/ }));
        await waitFor(() => expect(screen.getAllByDisplayValue("New Column").length).toBe(1));

        await user.click(screen.getAllByAltText("add")[0]);
        await user.type(screen.getByPlaceholderText("Title"), "Brand new");
        await user.click(screen.getByRole("button", { name: "Submit" }));
        expect(await screen.findByText("Brand new")).toBeTruthy();

        const created = calls.find((c) => c[0] === "POST" && c[1].endsWith("/tasks"));
        expect(created[2].title).toBe("Brand new");
        expect(created[2].deadline).toBe(null);

        await user.click(screen.getByText("Brand new"));
        await user.type(screen.getByPlaceholderText("Write a comment..."), "hello");
        await user.click(within(screen.getByText("Comments").parentElement).getByRole("button", { name: "Add" }));
        expect(await screen.findByText("hello")).toBeTruthy();
    });

    it("an unknown board goes back to the list of boards", async () => {
        localStorage.setItem("token", "tok");
        openAt("/board/999");
        expect(await screen.findByText("Projet integration")).toBeTruthy();
    });

    it("dashboard shows the statistics of the server", async () => {
        localStorage.setItem("token", "tok");
        openAt("/dashboard");
        expect(await screen.findByText("Tasks per priority")).toBeTruthy();
        expect(screen.getByText("100%")).toBeTruthy();
    });

    it("profile loads the user", async () => {
        localStorage.setItem("token", "tok");
        openAt("/profile");
        expect(await screen.findByDisplayValue("nadia@test.com")).toBeTruthy();
    });
});

describe("drag and drop", () => {
    const task = (id) => ({ id, title: `t${id}` });

    it("moves a task to another column and tells the backend the position", () => {
        const columns = [{ id: 1, tasks: [task(10), task(11)] }, { id: 2, tasks: [task(20)] }];
        let result;
        const moved = [];
        const { onDragEnd } = useDragDropDnd(columns, columns, (c) => (result = c), {
            onTaskMoved: (...args) => moved.push(args),
        });
        onDragEnd({
            type: "task", draggableId: "11",
            source: { droppableId: "1", index: 1 }, destination: { droppableId: "2", index: 0 },
        });
        expect(result.map((c) => c.tasks.map((t) => t.id))).toEqual([[10], [11, 20]]);
        expect(moved).toEqual([[11, 2, 0]]);
    });

    it("keeps the real order while a search hides some tasks", () => {
        const columns = [{ id: 1, tasks: [task(10), task(11), task(12)] }];
        const displayed = [{ id: 1, tasks: [task(12)] }];
        let result;
        const { onDragEnd } = useDragDropDnd(columns, displayed, (c) => (result = c));
        onDragEnd({
            type: "task", draggableId: "12",
            source: { droppableId: "1", index: 0 }, destination: { droppableId: "1", index: 0 },
        });
        expect(result[0].tasks.map((t) => t.id)).toEqual([10, 11, 12]);
    });

    it("reorders the columns and sends every id", () => {
        const columns = [{ id: 1, tasks: [] }, { id: 2, tasks: [] }, { id: 3, tasks: [] }];
        let result;
        let sent;
        const { onDragEnd } = useDragDropDnd(columns, columns, (c) => (result = c), {
            onColumnsReordered: (ids) => (sent = ids),
        });
        onDragEnd({ type: "column", draggableId: "3", source: { index: 2 }, destination: { index: 0 } });
        expect(sent).toEqual([3, 1, 2]);
        expect(result.map((c) => c.id)).toEqual([3, 1, 2]);
    });
});
