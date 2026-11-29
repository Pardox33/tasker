package com.nadia.tasker.controller;

import com.nadia.tasker.dto.TaskDtos.CommentRequest;
import com.nadia.tasker.dto.TaskDtos.CommentResponse;
import com.nadia.tasker.dto.TaskDtos.MoveTaskRequest;
import com.nadia.tasker.dto.TaskDtos.TaskRequest;
import com.nadia.tasker.dto.TaskDtos.TaskResponse;
import com.nadia.tasker.security.AuthUser;
import com.nadia.tasker.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/columns/{columnId}/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse create(@AuthenticationPrincipal AuthUser user, @PathVariable("columnId") Long columnId,
                               @Valid @RequestBody TaskRequest request) {
        return taskService.create(user.id(), columnId, request);
    }

    @PutMapping("/tasks/{id}")
    public TaskResponse update(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                               @Valid @RequestBody TaskRequest request) {
        return taskService.update(user.id(), id, request);
    }

    /** Drag and drop: new column + new position (0 = first). */
    @PutMapping("/tasks/{id}/move")
    public TaskResponse move(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                             @Valid @RequestBody MoveTaskRequest request) {
        return taskService.move(user.id(), id, request);
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        taskService.delete(user.id(), id);
    }

    @PostMapping("/tasks/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse addComment(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                                      @Valid @RequestBody CommentRequest request) {
        return taskService.addComment(user.id(), id, request);
    }

    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        taskService.deleteComment(user.id(), id);
    }
}
