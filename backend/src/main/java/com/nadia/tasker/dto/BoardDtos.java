package com.nadia.tasker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class BoardDtos {

    private BoardDtos() {
    }

    public record BoardRequest(@NotBlank @Size(max = 100) String name) {
    }

    public record ColumnRequest(@NotBlank @Size(max = 100) String title) {
    }

    /** All the column ids of the board, in the new order. */
    public record ColumnOrderRequest(@NotNull List<Long> columnIds) {
    }

    public record BoardSummaryResponse(Long id, String name, int columnCount, int taskCount) {
    }

    public record ColumnResponse(Long id, String title, List<TaskDtos.TaskResponse> tasks) {
    }

    public record BoardResponse(Long id, String name, List<ColumnResponse> columns) {
    }
}
