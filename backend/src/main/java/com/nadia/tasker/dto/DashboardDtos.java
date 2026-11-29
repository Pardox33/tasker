package com.nadia.tasker.dto;

import java.time.LocalDate;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record CountItem(String label, int value) {
    }

    /** days < 0 : the task is late. */
    public record DeadlineItem(Long id, String title, LocalDate deadline, long days,
                               Long boardId, String boardName, String columnTitle) {
    }

    public record DashboardResponse(
            int total,
            int done,
            int progress,
            List<CountItem> perColumn,
            List<CountItem> perPriority,
            List<DeadlineItem> overdue,
            List<DeadlineItem> thisWeek) {
    }
}
