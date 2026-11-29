import "./Boards.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { api } from "../api/api";

function Boards() {
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [newName, setNewName] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");

    // load the boards of the logged-in user
    useEffect(() => {
        api.boards
            .list()
            .then(setBoards)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    const createBoard = async (e) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        try {
            const board = await api.boards.create(name);
            setBoards([...boards, { id: board.id, name: board.name, columnCount: 0, taskCount: 0 }]);
            setNewName("");
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const startRename = (board) => {
        setEditingId(board.id);
        setEditName(board.name);
    };

    const saveRename = async (board) => {
        const name = editName.trim();
        setEditingId(null);
        if (!name || name === board.name) return;
        try {
            const updated = await api.boards.rename(board.id, name);
            setBoards(boards.map((b) => (b.id === board.id ? updated : b)));
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const deleteBoard = async (board) => {
        if (!window.confirm(`Delete the board "${board.name}" and all its tasks?`)) return;
        try {
            await api.boards.remove(board.id);
            setBoards(boards.filter((b) => b.id !== board.id));
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <>
            <Navbar />
            <main className="boards-page">
                <h1>My boards</h1>

                {error && <div className="api-error">{error}</div>}

                <form className="new-board-form" onSubmit={createBoard}>
                    <input
                        type="text"
                        placeholder="Name of the new board (one per project)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                    />
                    <button className="auth-btn" type="submit">
                        Create board
                    </button>
                </form>

                {loading && <p className="boards-empty">Loading your boards...</p>}

                {!loading && boards.length === 0 && (
                    <p className="boards-empty">You have no board yet. Create your first one above.</p>
                )}

                <div className="boards-grid">
                    {boards.map((board) => (
                        <div key={board.id} className="board-card">
                            {editingId === board.id ? (
                                <input
                                    className="board-card-input"
                                    value={editName}
                                    autoFocus
                                    onChange={(e) => setEditName(e.target.value)}
                                    onBlur={() => saveRename(board)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") e.target.blur();
                                        if (e.key === "Escape") setEditingId(null);
                                    }}
                                />
                            ) : (
                                <Link className="board-card-name" to={`/board/${board.id}`}>
                                    {board.name}
                                </Link>
                            )}
                            <p className="board-card-meta">
                                {board.columnCount} column(s) · {board.taskCount} task(s)
                            </p>
                            <div className="board-card-actions">
                                <Link to={`/board/${board.id}`}>Open</Link>
                                <button onClick={() => startRename(board)}>Rename</button>
                                <button className="danger" onClick={() => deleteBoard(board)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </main>
        </>
    );
}

export default Boards;
