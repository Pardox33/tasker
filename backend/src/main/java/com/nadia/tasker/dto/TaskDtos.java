package com.nadia.tasker.dto;

import com.nadia.tasker.entity.Priority;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public final class TaskDtos {

    private TaskDtos() {
    }

    public record SubtaskRequest(@NotBlank @Size(max = 300) String text, boolean done) {
    }

    /** Used to create AND to update a task (subtasks and labels are replaced by the given lists). */
    public record TaskRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            Priority priority,
            LocalDate deadline,
            List<Long> labelIds,
            @Valid List<SubtaskRequest> subtasks) {
    }

    public record MoveTaskRequest(@NotNull Long columnId, @Min(0) int position) {
    }

    public record CommentRequest(@NotBlank @Size(max = 1000) String text) {
    }

    public record SubtaskResponse(Long id, String text, boolean done) {
    }

    public record CommentResponse(Long id, String author, String text, String createdAt) {
    }

    public record TaskResponse(
            Long id,
            String title,
            String description,
            Priority priority,
            LocalDate deadline,
            List<Long> labelIds,
            List<SubtaskResponse> subtasks,
            List<CommentResponse> comments) {
    }
}
