import "./Column.css";
import { useState } from "react";
import Task from "./Task";
import AddWindow from "./AddWindow";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import add from "./assets/add.png";
import del from "./assets/delete.png";
import exp from "./assets/expand.png";
import { api } from "../api/api";
import { isDoneColumn } from "../utils/tasks";

function Column({ column, index, setColumns, onDelete, labels, setLabels, onError }) {
    const [showWindow, setShowWindow] = useState(false);
    const [isExpanded, setIsExpanded] = useState(true);
    const [selectedTask, setSelectedTask] = useState(null);

    // Replaces the tasks of THIS column in the state of the board
    const changeTasks = (change) =>
        setColumns((cols) =>
            cols.map((col) => (col.id === column.id ? { ...col, tasks: change(col.tasks) } : col)),
        );

    // The form (AddWindow) calls these two functions and waits for the result,
    // so it can show the error of the server and stay open.
    const addTask = async (payload) => {
        const created = await api.columns.addTask(column.id, payload);
        changeTasks((tasks) => [...tasks, created]);
    };

    const updateTask = async (taskId, payload) => {
        const updated = await api.tasks.update(taskId, payload);
        changeTasks((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
    };

    const deleteTask = async (taskId) => {
        try {
            await api.tasks.remove(taskId);
            changeTasks((tasks) => tasks.filter((t) => t.id !== taskId));
        } catch (err) {
            onError(err.message);
        }
    };

    // comments are saved right away by the form: keep the card up to date
    const changeComments = (taskId, comments) =>
        changeTasks((tasks) => tasks.map((t) => (t.id === taskId ? { ...t, comments } : t)));

    const saveColumnTitle = async (e) => {
        const input = e.target;
        const title = input.value.trim();
        if (!title) {
            input.value = column.title; // an empty title is not allowed
            return;
        }
        if (title === column.title) return;
        try {
            const updated = await api.columns.rename(column.id, title);
            setColumns((cols) =>
                cols.map((col) => (col.id === column.id ? { ...col, title: updated.title } : col)),
            );
        } catch (err) {
            input.value = column.title;
            onError(err.message);
        }
    };

    return (
        <Draggable draggableId={String(column.id)} index={index}>
            {(provided) => (
                <div
                    className="column"
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                >
                    <div className="icon-handle">
                        <div className="column-drag-handle" {...provided.dragHandleProps}>
                            ☰
                        </div>
                        <div className="icons">
                            <span className="count">{column.tasks.length}</span>
                            <img src={add} alt="add" onClick={() => setShowWindow(true)} />
                            <img
                                src={exp}
                                alt="expand"
                                onClick={() => setIsExpanded(!isExpanded)}
                            />
                            <img src={del} alt="delete" onClick={onDelete} />
                        </div>
                    </div>

                    <div className="column-header">
                        {/* uncontrolled input: the title is sent to the server when the field loses focus */}
                        <input
                            key={column.title}
                            className="column-title"
                            defaultValue={column.title}
                            placeholder="Enter column title"
                            onBlur={saveColumnTitle}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") e.target.blur();
                            }}
                            onFocus={(e) => {
                                if (e.target.value === "New Column") {
                                    e.target.select();
                                }
                            }}
                        />
                    </div>

                    {isExpanded && (
                        <Droppable droppableId={String(column.id)} type="task" direction="vertical">
                            {(provided) => (
                                <div
                                    className="column-body"
                                    ref={provided.innerRef}
                                    {...provided.droppableProps}
                                >
                                    {column.tasks.map((task, idx) => (
                                        <Task
                                            key={task.id}
                                            task={task}
                                            index={idx}
                                            labels={labels}
                                            isDone={isDoneColumn(column.title)}
                                            onDelete={() => deleteTask(task.id)}
                                            onClick={() => {
                                                setSelectedTask(task);
                                                setShowWindow(true);
                                            }}
                                        />
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    )}

                    {showWindow && (
                        <AddWindow
                            onClose={() => {
                                setShowWindow(false);
                                setSelectedTask(null);
                            }}
                            task={selectedTask}
                            labels={labels}
                            setLabels={setLabels}
                            onAddTask={addTask}
                            onUpdateTask={(payload) => updateTask(selectedTask.id, payload)}
                            onCommentsChange={(comments) => changeComments(selectedTask.id, comments)}
                        />
                    )}
                </div>
            )}
        </Draggable>
    );
}

export default Column;
