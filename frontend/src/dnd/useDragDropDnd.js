// `columns`          = the real data (what is saved)
// `displayedColumns` = what the screen shows (after search and sort)
// The drop position is given in "displayed" indexes, so we translate it
// back to the real data using the ids. This keeps drag and drop correct
// while a search or a sort is active.
//
// The screen is updated first (setColumns), then the backend is told:
//   onColumnsReordered(columnIds)               -> PUT /boards/{id}/columns/order
//   onTaskMoved(taskId, columnId, position)     -> PUT /tasks/{id}/move
//
// The ids of the dnd library are strings, the ids of the backend are numbers:
// that is why every comparison uses String(...).
export function useDragDropDnd(
    columns,
    displayedColumns,
    setColumns,
    { onColumnsReordered, onTaskMoved } = {},
) {
    const onDragEnd = ({ source, destination, type, draggableId }) => {
        if (!destination) return;

        if (type === "column") {
            const moved = columns.find((c) => String(c.id) === draggableId);
            const displayedRest = displayedColumns.filter((c) => String(c.id) !== draggableId);
            const before = displayedRest[destination.index]; // column that will follow

            const rest = columns.filter((c) => String(c.id) !== draggableId);
            const at = before ? rest.findIndex((c) => c.id === before.id) : rest.length;
            rest.splice(at, 0, moved);

            setColumns(rest);
            if (onColumnsReordered) onColumnsReordered(rest.map((c) => c.id));
            return;
        }

        if (type === "task") {
            const fromCol = columns.find((c) => String(c.id) === source.droppableId);
            const moved = fromCol.tasks.find((t) => String(t.id) === draggableId);

            const toDisplayed = displayedColumns.find(
                (c) => String(c.id) === destination.droppableId,
            );
            const displayedRest = toDisplayed.tasks.filter((t) => String(t.id) !== draggableId);
            const before = displayedRest[destination.index]; // task that will follow

            let newPosition = 0;
            const newCols = columns.map((col) => {
                let tasks = col.tasks;
                if (String(col.id) === source.droppableId) {
                    tasks = tasks.filter((t) => t.id !== moved.id);
                }
                if (String(col.id) === destination.droppableId) {
                    tasks = [...tasks];
                    const at = before ? tasks.findIndex((t) => t.id === before.id) : tasks.length;
                    tasks.splice(at, 0, moved);
                    newPosition = at;
                }
                return { ...col, tasks };
            });

            setColumns(newCols);
            const destColumn = columns.find((c) => String(c.id) === destination.droppableId);
            if (onTaskMoved) onTaskMoved(moved.id, destColumn.id, newPosition);
        }
    };

    return { onDragEnd };
}
