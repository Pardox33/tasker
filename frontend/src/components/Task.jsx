import "./Task.css";
import del from "./assets/close.png";
import { Draggable } from "@hello-pangea/dnd";
import { getDeadlineStatus } from "../utils/tasks";

function Task({ task, index, onDelete, onClick, labels = [], isDone = false }) {
    // labels of this task (a deleted label is simply ignored)
    const taskLabels = (task.labelIds || [])
        .map((id) => labels.find((l) => l.id === id))
        .filter(Boolean);

    const subtasks = task.subtasks || [];
    const doneCount = subtasks.filter((s) => s.done).length;
    const percent = subtasks.length
        ? Math.round((doneCount / subtasks.length) * 100)
        : 0;

    const commentCount = (task.comments || []).length;
    const status = getDeadlineStatus(task.deadline, isDone);

    return (
        <Draggable draggableId={String(task.id)} index={index}>
            {(provided) => (
                <div
                    className={`task-card ${status || ""}`}
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    onClick={onClick}
                >
                    {taskLabels.length > 0 && (
                        <div className="task-labels">
                            {taskLabels.map((l) => (
                                <span
                                    key={l.id}
                                    className="label-pill"
                                    style={{ background: l.color }}
                                >
                                    {l.name}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="task-content">
                        <div className="tit-img">
                            <h3>{task.title}</h3>
                            <img
                                src={del}
                                alt="delete"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete();
                                }}
                            />
                        </div>
                        <p className="description">{task.description}</p>
                    </div>

                    {subtasks.length > 0 && (
                        <div className="progress-wrap">
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${percent}%` }} />
                            </div>
                            <span className="progress-text">
                                {doneCount}/{subtasks.length}
                            </span>
                        </div>
                    )}

                    <hr />

                    <div className="task-pri-dead">
                        <div className="priority">
                            <span className="label">Priority:</span>
                            <span className={`badge ${task.priority?.toLowerCase()}`}>
                                {task.priority}
                            </span>
                        </div>
                        <div className="deadline">
                            <span className="label">Deadline:</span>
                            <span>
                                {task.deadline}
                                {status === "overdue" && (
                                    <span className="due-flag overdue">Overdue</span>
                                )}
                                {status === "soon" && (
                                    <span className="due-flag soon">Due soon</span>
                                )}
                            </span>
                        </div>
                        {commentCount > 0 && (
                            <div className="comment-count">💬 {commentCount}</div>
                        )}
                    </div>
                </div>
            )}
        </Draggable>
    );
}

export default Task;
