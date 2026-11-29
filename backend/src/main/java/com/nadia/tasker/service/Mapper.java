package com.nadia.tasker.service;

import com.nadia.tasker.dto.AuthDtos.UserResponse;
import com.nadia.tasker.dto.BoardDtos.BoardResponse;
import com.nadia.tasker.dto.BoardDtos.ColumnResponse;
import com.nadia.tasker.dto.LabelDtos.LabelResponse;
import com.nadia.tasker.dto.TaskDtos.CommentResponse;
import com.nadia.tasker.dto.TaskDtos.SubtaskResponse;
import com.nadia.tasker.dto.TaskDtos.TaskResponse;
import com.nadia.tasker.entity.Board;
import com.nadia.tasker.entity.BoardColumn;
import com.nadia.tasker.entity.Comment;
import com.nadia.tasker.entity.Label;
import com.nadia.tasker.entity.Task;
import com.nadia.tasker.entity.User;

import java.util.Comparator;
import java.util.List;

/** Converts entities to the JSON objects sent to the client. Call it inside a transaction (lazy data). */
public final class Mapper {

    private Mapper() {
    }

    public static UserResponse user(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail());
    }

    public static LabelResponse label(Label label) {
        return new LabelResponse(label.getId(), label.getName(), label.getColor());
    }

    public static CommentResponse comment(Comment comment) {
        return new CommentResponse(comment.getId(), comment.getAuthor(), comment.getText(),
                comment.getCreatedAt().toString());
    }

    public static TaskResponse task(Task task) {
        List<Long> labelIds = task.getLabels().stream().map(Label::getId).sorted().toList();
        List<SubtaskResponse> subtasks = task.getSubtasks().stream()
                .map(s -> new SubtaskResponse(s.getId(), s.getText(), s.isDone()))
                .toList();
        List<CommentResponse> comments = task.getComments().stream().map(Mapper::comment).toList();
        return new TaskResponse(task.getId(), task.getTitle(), task.getDescription(), task.getPriority(),
                task.getDeadline(), labelIds, subtasks, comments);
    }

    public static ColumnResponse column(BoardColumn column) {
        List<TaskResponse> tasks = column.getTasks().stream()
                .sorted(Comparator.comparingInt(Task::getPosition))
                .map(Mapper::task)
                .toList();
        return new ColumnResponse(column.getId(), column.getTitle(), tasks);
    }

    public static BoardResponse board(Board board) {
        List<ColumnResponse> columns = board.getColumns().stream()
                .sorted(Comparator.comparingInt(BoardColumn::getPosition))
                .map(Mapper::column)
                .toList();
        return new BoardResponse(board.getId(), board.getName(), columns);
    }
}
