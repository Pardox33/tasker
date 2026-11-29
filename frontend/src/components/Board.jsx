import "./Board.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import Column from "./Column.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import AddIcon from "./assets/add.png";
import SearchIcon from "./assets/search.png";
import FilterIcon from "./assets/filter.png";
import clearIcon from "./assets/clean.png";
import boardIcon from "./assets/planning.png";
import { useDragDropDnd } from "../dnd/useDragDropDnd.js";
import { api } from "../api/api.js";
import { sortTasks } from "../utils/tasks.js";

function Board() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [board, setBoard] = useState(null); // { id, name, columns } from the server
    const [labels, setLabels] = useState([]); // labels of the user
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleDraft, setTitleDraft] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState(""); // "", "priority" or "deadline"
    const [showFilter, setShowFilter] = useState(false);
    const filterRef = useRef(null);

    const columns = useMemo(() => board?.columns ?? [], [board]);

    // first load of the board and of the labels
    useEffect(() => {
        let cancelled = false;
        Promise.all([api.boards.get(id), api.labels.list()])
            .then(([boardData, labelData]) => {
                if (cancelled) return;
                setBoard(boardData);
                setLabels(labelData);
                setError("");
            })
            .catch((err) => {
                if (cancelled) return;
                if (err.status === 404) navigate("/boards", { replace: true }); // unknown board
                else setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [id, navigate]);

    // reload the real state (used when the server refuses a drag and drop)
    const reloadBoard = async () => {
        try {
            setBoard(await api.boards.get(id));
        } catch (err) {
            setError(err.message);
        }
    };

    // Update the columns of the board in the state (used by Column and by drag and drop)
    const setColumns = (updater) =>
        setBoard((b) =>
            b
                ? {
                    ...b,
                    columns: typeof updater === "function" ? updater(b.columns) : updater,
                }
                : b,
        );

    // What the screen shows: search, then sort (the data itself is not changed)
    const displayedColumns = useMemo(() => {
        const q = search.trim().toLowerCase();
        return columns
            .map((col) => ({
                ...col,
                tasks: sortTasks(
                    col.tasks.filter((t) => t.title.toLowerCase().includes(q)),
                    sortBy,
                ),
            }))
            .filter((col) => !q || col.tasks.length > 0);
    }, [columns, search, sortBy]);

    // Drag and drop: the screen is already updated, we tell the server.
    // If the server refuses, we reload the real state.
    const { onDragEnd } = useDragDropDnd(columns, displayedColumns, setColumns, {
        onColumnsReordered: async (columnIds) => {
            try {
                await api.boards.reorderColumns(id, columnIds);
            } catch (err) {
                setError(err.message);
                reloadBoard();
            }
        },
        onTaskMoved: async (taskId, columnId, position) => {
            try {
                await api.tasks.move(taskId, columnId, position);
            } catch (err) {
                setError(err.message);
                reloadBoard();
            }
        },
    });

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) {
                setShowFilter(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (!board) {
        return (
            <p className="api-loading">
                {loading ? (
                    "Loading the board..."
                ) : (
                    <>
                        {error || "Board not found."} <Link to="/boards">Back to my boards</Link>
                    </>
                )}
            </p>
        );
    }

    const saveTitle = async () => {
        setIsEditingTitle(false);
        const name = titleDraft.trim();
        if (!name || name === board.name) return;
        try {
            const updated = await api.boards.rename(id, name);
            setBoard((b) => ({ ...b, name: updated.name }));
        } catch (err) {
            setError(err.message);
        }
    };

    const addColumn = async () => {
        try {
            const column = await api.boards.addColumn(id, "New Column");
            setColumns((cols) => [...cols, column]);
        } catch (err) {
            setError(err.message);
        }
    };

    const deleteColumn = async (colId) => {
        const col = columns.find((c) => c.id === colId);
        if (
            col.tasks.length > 0 &&
            !window.confirm(`Delete "${col.title}" and its ${col.tasks.length} task(s)?`)
        ) {
            return;
        }
        try {
            await api.columns.remove(colId);
            setColumns((cols) => cols.filter((c) => c.id !== colId));
        } catch (err) {
            setError(err.message);
        }
    };

    const clearBoard = async () => {
        if (
            !window.confirm(
                "Are you sure you want to clear the entire board? This cannot be undone.",
            )
        ) {
            return;
        }
        try {
            await api.boards.clear(id);
            setColumns([]);
        } catch (err) {
            setError(err.message);
        }
    };

    const noResults = search.trim() && displayedColumns.length === 0;

    return (
        <>
            <div className="all-board-header">
                <header className="header-page-board">
                    <Link className="logo-brd" to="/">
                        tasker
                    </Link>
                    <div className="user-search">
                        <div className="search-bar" ref={filterRef}>
                            <img
                                src={FilterIcon}
                                alt="sort"
                                className="fil"
                                onClick={() => setShowFilter(!showFilter)}
                            />
                            <img src={SearchIcon} alt="search" className="sear" />
                            <input
                                type="text"
                                placeholder="Search task..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            {showFilter && (
                                <select
                                    className="fildiv"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                >
                                    <option value="">No sorting</option>
                                    <option value="priority">Sort by Priority</option>
                                    <option value="deadline">Sort by Deadline</option>
                                </select>
                            )}
                        </div>

                        <ThemeToggle />

                        <div className="board-actions">
                            <button
                                className="action-btn clear-btn"
                                onClick={clearBoard}
                                title="Clear board"
                            >
                                <img src={clearIcon} className="clear-icon" alt="clear board" />
                                Clear Board
                            </button>
                        </div>
                    </div>
                </header>
            </div>

            <div className="board-content">
                <section className="board-header">
                    <Link className="back-link" to="/boards">
                        ← My boards
                    </Link>
                    <Link className="back-link" to="/dashboard">
                        Dashboard
                    </Link>
                    <div className="board-title-container">
                        {isEditingTitle ? (
                            <input
                                type="text"
                                value={titleDraft}
                                onChange={(e) => setTitleDraft(e.target.value)}
                                className="board-title-input"
                                placeholder="Enter board name"
                                autoFocus
                                onBlur={saveTitle}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") e.target.blur();
                                }}
                            />
                        ) : (
                            <div
                                className="board-title-display"
                                onClick={() => {
                                    setTitleDraft(board.name);
                                    setIsEditingTitle(true);
                                }}
                            >
                                {board.name}
                            </div>
                        )}
                    </div>
                </section>

                {error && (
                    <div className="api-error" onClick={() => setError("")} title="Click to close">
                        {error}
                    </div>
                )}

                <section className="board-body">
                    <DragDropContext onDragEnd={onDragEnd}>
                        <Droppable droppableId="board" direction="horizontal" type="column">
                            {(provided) => (
                                <div
                                    className="columns-droppable"
                                    ref={provided.innerRef}
                                    {...provided.droppableProps}
                                >
                                    {displayedColumns.map((col, idx) => (
                                        <Column
                                            key={col.id}
                                            column={col}
                                            index={idx}
                                            setColumns={setColumns}
                                            onDelete={() => deleteColumn(col.id)}
                                            labels={labels}
                                            setLabels={setLabels}
                                            onError={setError}
                                        />
                                    ))}
                                    {provided.placeholder}
                                    <button className="add-column-btn" onClick={addColumn}>
                                        <img src={AddIcon} alt="add" />
                                        <span>Add Column</span>
                                    </button>
                                </div>
                            )}
                        </Droppable>
                    </DragDropContext>
                    {noResults && <div className="no-results">No tasks found</div>}

                    {columns.length === 0 && (
                        <div className="empty-board-message">
                            <img src={boardIcon} className="empty-state-icon" alt="board icon" />
                            <h3>This board is empty</h3>
                            <p>
                                Click <strong>"Add Column"</strong> to create your first column.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

export default Board;
