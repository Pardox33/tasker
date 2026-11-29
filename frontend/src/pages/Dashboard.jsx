import "./Dashboard.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { BarChart, DonutChart } from "../components/Charts";
import { api } from "../api/api";
import { describeDays } from "../utils/stats";

const PRIORITY_COLORS = {
    Critical: "var(--danger)",
    High: "var(--high-fg)",
    Medium: "var(--medium-fg)",
    Low: "var(--low-fg)",
};

function DeadlineList({ title, items, emptyText }) {
    return (
        <section className="dash-card">
            <h2>
                {title} <span className="dash-muted">({items.length})</span>
            </h2>
            {items.length === 0 && <p className="dash-muted">{emptyText}</p>}
            <ul className="deadline-list">
                {items.map((item) => (
                    <li key={item.id}>
                        <Link to={`/board/${item.boardId}`}>
                            <strong>{item.title}</strong>
                        </Link>
                        <span className="dash-muted">
                            {item.boardName} · {item.columnTitle}
                        </span>
                        <span className={`deadline-when ${item.days < 0 ? "late" : ""}`}>
                            {describeDays(item.days)} ({item.deadline})
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Dashboard() {
    const [boards, setBoards] = useState([]);
    const [selected, setSelected] = useState("all");
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    // the boards of the selector
    useEffect(() => {
        api.boards
            .list()
            .then(setBoards)
            .catch((err) => setError(err.message));
    }, []);

    // the statistics are computed by the backend (all boards, or one board)
    useEffect(() => {
        let cancelled = false;
        api.dashboard
            .get(selected === "all" ? undefined : selected)
            .then((data) => {
                if (!cancelled) {
                    setStats(data);
                    setError("");
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            });
        return () => {
            cancelled = true;
        };
    }, [selected]);

    return (
        <>
            <Navbar />
            <main className="dashboard">
                <div className="dash-head">
                    <h1>Dashboard</h1>
                    <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                        <option value="all">All boards</option>
                        {boards.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.name}
                            </option>
                        ))}
                    </select>
                </div>

                {error && <div className="api-error">{error}</div>}

                {!stats ? (
                    !error && <p className="dash-muted">Loading the dashboard...</p>
                ) : stats.total === 0 ? (
                    <p className="dash-muted">
                        No task yet. Create a task in one of your <Link to="/boards">boards</Link>{" "}
                        to see the statistics.
                    </p>
                ) : (
                    <>
                        <div className="stat-cards">
                            <div className="stat-card">
                                <span className="stat-value">{stats.total}</span>
                                <span className="dash-muted">Tasks</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-value">{stats.done}</span>
                                <span className="dash-muted">Done</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-value late">{stats.overdue.length}</span>
                                <span className="dash-muted">Overdue</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-value">{stats.thisWeek.length}</span>
                                <span className="dash-muted">Due this week</span>
                            </div>
                        </div>

                        <div className="charts-grid">
                            <section className="dash-card">
                                <h2>Progress</h2>
                                <DonutChart
                                    value={stats.done}
                                    total={stats.total}
                                    label={`${stats.done} of ${stats.total} tasks done`}
                                />
                            </section>
                            <section className="dash-card">
                                <h2>Tasks per column</h2>
                                <BarChart data={stats.perColumn} />
                            </section>
                            <section className="dash-card">
                                <h2>Tasks per priority</h2>
                                <BarChart
                                    data={stats.perPriority.map((p) => ({
                                        ...p,
                                        color: PRIORITY_COLORS[p.label],
                                    }))}
                                />
                            </section>
                        </div>

                        <div className="deadlines-grid">
                            <DeadlineList
                                title="Overdue"
                                items={stats.overdue}
                                emptyText="Nothing is late. Well done!"
                            />
                            <DeadlineList
                                title="Due in the next 7 days"
                                items={stats.thisWeek}
                                emptyText="No deadline this week."
                            />
                        </div>
                    </>
                )}
            </main>
        </>
    );
}

export default Dashboard;
