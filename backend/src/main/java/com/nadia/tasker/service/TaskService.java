package com.nadia.tasker.service;

import com.nadia.tasker.dto.TaskDtos.CommentRequest;
import com.nadia.tasker.dto.TaskDtos.CommentResponse;
import com.nadia.tasker.dto.TaskDtos.MoveTaskRequest;
import com.nadia.tasker.dto.TaskDtos.SubtaskRequest;
import com.nadia.tasker.dto.TaskDtos.TaskRequest;
import com.nadia.tasker.dto.TaskDtos.TaskResponse;
import com.nadia.tasker.entity.BoardColumn;
import com.nadia.tasker.entity.Comment;
import com.nadia.tasker.entity.Priority;
import com.nadia.tasker.entity.Subtask;
import com.nadia.tasker.entity.Task;
import com.nadia.tasker.entity.User;
import com.nadia.tasker.exception.ApiException;
import com.nadia.tasker.repository.ColumnRepository;
import com.nadia.tasker.repository.CommentRepository;
import com.nadia.tasker.repository.LabelRepository;
import com.nadia.tasker.repository.TaskRepository;
import com.nadia.tasker.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository tasks;
    private final ColumnRepository columns;
    private final LabelRepository labels;
    private final CommentRepository comments;
    private final UserRepository users;

    public TaskService(TaskRepository tasks, ColumnRepository columns, LabelRepository labels,
                       CommentRepository comments, UserRepository users) {
        this.tasks = tasks;
        this.columns = columns;
        this.labels = labels;
        this.comments = comments;
        this.users = users;
    }

    private Task owned(Long taskId, Long userId) {
        return tasks.findOwned(taskId, userId).orElseThrow(() -> ApiException.notFound("Task not found"));
    }

    private BoardColumn ownedColumn(Long columnId, Long userId) {
        return columns.findOwned(columnId, userId).orElseThrow(() -> ApiException.notFound("Column not found"));
    }

    /** Copies the request into the task. Labels and subtasks are replaced by the given lists. */
    private void apply(Task task, TaskRequest request, Long userId) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setPriority(request.priority() == null ? Priority.Low : request.priority());
        task.setDeadline(request.deadline());

        task.getLabels().clear();
        if (request.labelIds() != null && !request.labelIds().isEmpty()) {
            task.getLabels().addAll(labels.findAllByIdInAndOwnerId(request.labelIds(), userId));
        }

        task.getSubtasks().clear(); // orphanRemoval deletes the old ones
        if (request.subtasks() != null) {
            for (SubtaskRequest s : request.subtasks()) {
                task.getSubtasks().add(new Subtask(task, s.text().trim(), s.done()));
            }
        }
    }

    private static void renumber(BoardColumn column) {
        List<Task> ordered = column.getTasks().stream()
                .sorted(Comparator.comparingInt(Task::getPosition))
                .toList();
        for (int i = 0; i < ordered.size(); i++) {
            ordered.get(i).setPosition(i);
        }
    }

    // ---------- Tasks ----------

    @Transactional
    public TaskResponse create(Long userId, Long columnId, TaskRequest request) {
        BoardColumn column = ownedColumn(columnId, userId);
        Task task = new Task(column, column.getTasks().size()); // at the end of the column
        apply(task, request, userId);
        column.getTasks().add(task);
        tasks.saveAndFlush(task);
        return Mapper.task(task);
    }

    @Transactional
    public TaskResponse update(Long userId, Long taskId, TaskRequest request) {
        Task task = owned(taskId, userId);
        apply(task, request, userId);
        tasks.saveAndFlush(task);
        return Mapper.task(task);
    }

    @Transactional
    public void delete(Long userId, Long taskId) {
        Task task = owned(taskId, userId);
        BoardColumn column = task.getBoardColumn();
        column.getTasks().remove(task);
        tasks.delete(task);
        renumber(column);
    }

    /** Moves a task to a column of the same board, at the given position (0 = first). */
    @Transactional
    public TaskResponse move(Long userId, Long taskId, MoveTaskRequest request) {
        Task task = owned(taskId, userId);
        BoardColumn source = task.getBoardColumn();
        BoardColumn target = ownedColumn(request.columnId(), userId);
        if (!source.getBoard().getId().equals(target.getBoard().getId())) {
            throw ApiException.badRequest("A task can only be moved inside its own board");
        }
        boolean sameColumn = source.getId().equals(target.getId());

        List<Task> ordered = new ArrayList<>(target.getTasks().stream()
                .sorted(Comparator.comparingInt(Task::getPosition))
                .toList());
        ordered.remove(task);
        ordered.add(Math.min(request.position(), ordered.size()), task);

        if (!sameColumn) {
            source.getTasks().remove(task);
            target.getTasks().add(task);
            task.setBoardColumn(target);
        }
        for (int i = 0; i < ordered.size(); i++) {
            ordered.get(i).setPosition(i);
        }
        if (!sameColumn) {
            renumber(source);
        }
        return Mapper.task(task);
    }

    // ---------- Comments ----------

    @Transactional
    public CommentResponse addComment(Long userId, Long taskId, CommentRequest request) {
        Task task = owned(taskId, userId);
        User author = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("User not found"));
        Comment comment = new Comment(task, author.getName(), request.text().trim(), Instant.now());
        task.getComments().add(comment);
        comments.saveAndFlush(comment);
        return Mapper.comment(comment);
    }

    @Transactional
    public void deleteComment(Long userId, Long commentId) {
        Comment comment = comments.findOwned(commentId, userId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));
        comment.getTask().getComments().remove(comment); // orphanRemoval deletes it
    }
}
