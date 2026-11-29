import "./AddWindow.css";
import { useState } from "react";
import exit from "./assets/cross.png";
import { api } from "../api/api";
import { LABEL_COLORS } from "../utils/tasks";

const todayString = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd

function AddWindow({
    onClose,
    onAddTask,
    onUpdateTask,
    onCommentsChange,
    task,
    labels = [],
    setLabels,
}) {
    const [title, setTitle] = useState(task?.title || "");
    const [description, setDescription] = useState(task?.description || "");
    const [priority, setPriority] = useState(task?.priority || "Low");
    const [deadline, setDeadline] = useState(task?.deadline || "");
    const [labelIds, setLabelIds] = useState(task?.labelIds || []);
    const [subtasks, setSubtasks] = useState(task?.subtasks || []);
    const [comments, setComments] = useState(task?.comments || []);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const [newLabelName, setNewLabelName] = useState("");
    const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);
    const [newSubtask, setNewSubtask] = useState("");
    const [newComment, setNewComment] = useState("");

    // ---------- Labels (saved right away on the server) ----------
    const toggleLabel = (id) =>
        setLabelIds(labelIds.includes(id) ? labelIds.filter((l) => l !== id) : [...labelIds, id]);

    const createLabel = async () => {
        const name = newLabelName.trim();
        if (!name) return;
        try {
            const label = await api.labels.create(name, newLabelColor);
            setLabels([...labels, label]);
            setLabelIds([...labelIds, label.id]); // directly attached to this task
            setNewLabelName("");
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const deleteLabel = async (id) => {
        if (!window.confirm("Delete this label from all tasks?")) return;
        try {
            await api.labels.remove(id);
            setLabels(labels.filter((l) => l.id !== id));
            setLabelIds(labelIds.filter((l) => l !== id));
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    // ---------- Subtasks (saved with the task) ----------
    const addSubtask = () => {
        const text = newSubtask.trim();
        if (!text) return;
        setSubtasks([...subtasks, { id: crypto.randomUUID(), text, done: false }]);
        setNewSubtask("");
    };

    const toggleSubtask = (id) =>
        setSubtasks(subtasks.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));

    const removeSubtask = (id) => setSubtasks(subtasks.filter((s) => s.id !== id));

    // ---------- Comments (saved right away, only for an existing task) ----------
    const addComment = async () => {
        const text = newComment.trim();
        if (!text) return;
        try {
            const comment = await api.tasks.addComment(task.id, text); // author and date: set by the server
            const updated = [...comments, comment];
            setComments(updated);
            onCommentsChange(updated);
            setNewComment("");
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const removeComment = async (id) => {
        try {
            await api.comments.remove(id);
            const updated = comments.filter((c) => c.id !== id);
            setComments(updated);
            onCommentsChange(updated);
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    // ---------- Save ----------
    const handleSave = async () => {
        if (!title.trim()) {
            setError("The title is required.");
            return;
        }

        // past deadline: warn the user before saving
        const deadlineChanged = !task || deadline !== task.deadline;
        if (
            deadline &&
            deadline < todayString() &&
            deadlineChanged &&
            !window.confirm(
                "The deadline is in the past: this task will be marked as overdue.\n\nDo you want to save it anyway?",
            )
        ) {
            return;
        }

        const payload = {
            title: title.trim(),
            description,
            priority,
            deadline: deadline || null,
            labelIds,
            subtasks: subtasks.map((s) => ({ text: s.text, done: s.done })),
        };

        setSaving(true);
        try {
            if (task) await onUpdateTask(payload);
            else await onAddTask(payload);
            onClose();
        } catch (err) {
            const first = Object.values(err.errors || {})[0];
            setError(first ? `${err.message}: ${first}` : err.message);
            setSaving(false);
        }
    };

    const doneCount = subtasks.filter((s) => s.done).length;

    return (
        <div className="add-window-layout">
            <div className="add-window">
                <img src={exit} alt="del" className="close-btn" onClick={onClose} />

                <div className="task-form">
                    <input
                        type="text"
                        placeholder="Title"
                        value={title}
                        onChange={(e) => {
                            setTitle(e.target.value);
                            setError("");
                        }}
                    />
                    {error && <span className="form-error">{error}</span>}
                    <textarea
                        placeholder="Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                    <hr />
                    <div className="priority">
                        Priority :
                        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                            <option>Critical</option>
                            <option>High</option>
                            <option>Medium</option>
                            <option>Low</option>
                        </select>
                    </div>
                    <div className="date">
                        Deadline :
                        <input
                            type="date"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                        />
                    </div>

                    {/* ---------- Labels ---------- */}
                    <hr />
                    <div className="form-section">
                        <h4>Labels</h4>
                        <div className="label-list">
                            {labels.map((l) => (
                                <span key={l.id} className="label-row">
                                    <button
                                        type="button"
                                        className={`label-chip ${labelIds.includes(l.id) ? "selected" : ""}`}
                                        style={{ background: l.color }}
                                        onClick={() => toggleLabel(l.id)}
                                    >
                                        {labelIds.includes(l.id) && "✓ "}
                                        {l.name}
                                    </button>
                                    <button
                                        type="button"
                                        className="mini-btn"
                                        title="Delete this label"
                                        onClick={() => deleteLabel(l.id)}
                                    >
                                        ×
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="inline-add">
                            <input
                                type="text"
                                placeholder="New label..."
                                value={newLabelName}
                                onChange={(e) => setNewLabelName(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && createLabel()}
                            />
                            <button type="button" className="small-btn" onClick={createLabel}>
                                Add
                            </button>
                        </div>
                        <div className="color-picker">
                            {LABEL_COLORS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    className={`color-dot ${newLabelColor === c ? "selected" : ""}`}
                                    style={{ background: c }}
                                    onClick={() => setNewLabelColor(c)}
                                    aria-label={`Color ${c}`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* ---------- Subtasks ---------- */}
                    <hr />
                    <div className="form-section">
                        <h4>
                            Subtasks{" "}
                            {subtasks.length > 0 && (
                                <span className="muted">
                                    ({doneCount}/{subtasks.length})
                                </span>
                            )}
                        </h4>
                        {subtasks.map((s) => (
                            <div key={s.id} className="subtask-row">
                                <label className={s.done ? "done" : ""}>
                                    <input
                                        type="checkbox"
                                        checked={s.done}
                                        onChange={() => toggleSubtask(s.id)}
                                    />
                                    {s.text}
                                </label>
                                <button
                                    type="button"
                                    className="mini-btn"
                                    onClick={() => removeSubtask(s.id)}
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                        <div className="inline-add">
                            <input
                                type="text"
                                placeholder="Add a subtask..."
                                value={newSubtask}
                                onChange={(e) => setNewSubtask(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addSubtask()}
                            />
                            <button type="button" className="small-btn" onClick={addSubtask}>
                                Add
                            </button>
                        </div>
                    </div>

                    {/* ---------- Comments ---------- */}
                    <hr />
                    <div className="form-section">
                        <h4>Comments</h4>
                        {!task ? (
                            <p className="muted">Save the task first, then open it to add comments.</p>
                        ) : (
                            <>
                                {comments.map((c) => (
                                    <div key={c.id} className="comment">
                                        <div className="comment-head">
                                            <strong>{c.author}</strong>
                                            <span className="muted">
                                                {new Date(c.createdAt).toLocaleString()}
                                            </span>
                                            <button
                                                type="button"
                                                className="mini-btn"
                                                onClick={() => removeComment(c.id)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                        <p>{c.text}</p>
                                    </div>
                                ))}
                                <div className="inline-add">
                                    <input
                                        type="text"
                                        placeholder="Write a comment..."
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && addComment()}
                                    />
                                    <button type="button" className="small-btn" onClick={addComment}>
                                        Add
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <button className="add-task-btn" onClick={handleSave} disabled={saving}>
                        {saving ? "Saving..." : "Submit"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AddWindow;
