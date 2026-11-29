package com.nadia.tasker.service;

import com.nadia.tasker.dto.DashboardDtos.CountItem;
import com.nadia.tasker.dto.DashboardDtos.DashboardResponse;
import com.nadia.tasker.dto.DashboardDtos.DeadlineItem;
import com.nadia.tasker.entity.Board;
import com.nadia.tasker.entity.BoardColumn;
import com.nadia.tasker.entity.Priority;
import com.nadia.tasker.entity.Task;
import com.nadia.tasker.exception.ApiException;
import com.nadia.tasker.repository.BoardRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Same rules as utils/stats.js in the React application. */
@Service
public class DashboardService {

    // A column with one of these names holds finished tasks (never shown as late)
    private static final Set<String> DONE_NAMES = Set.of("done", "terminé", "termine", "finished", "completed");

    private final BoardRepository boards;

    public DashboardService(BoardRepository boards) {
        this.boards = boards;
    }

    /** boardId = null : all the boards of the user. */
    @Transactional(readOnly = true)
    public DashboardResponse get(Long userId, Long boardId) {
        List<Board> scope;
        if (boardId != null) {
            scope = List.of(boards.findByIdAndOwnerId(boardId, userId)
                    .orElseThrow(() -> ApiException.notFound("Board not found")));
        } else {
            scope = boards.findByOwnerIdOrderByIdAsc(userId);
        }

        LocalDate today = LocalDate.now();
        Map<String, Integer> perColumn = new LinkedHashMap<>();
        Map<Priority, Integer> perPriority = new EnumMap<>(Priority.class);
        List<DeadlineItem> overdue = new ArrayList<>();
        List<DeadlineItem> thisWeek = new ArrayList<>();
        int total = 0;
        int done = 0;

        for (Board board : scope) {
            for (BoardColumn column : board.getColumns()) {
                boolean isDone = DONE_NAMES.contains(column.getTitle().trim().toLowerCase(Locale.ROOT));
                perColumn.merge(column.getTitle(), column.getTasks().size(), Integer::sum);

                for (Task task : column.getTasks()) {
                    total++;
                    if (isDone) {
                        done++;
                    }
                    perPriority.merge(task.getPriority(), 1, Integer::sum);

                    if (isDone || task.getDeadline() == null) {
                        continue; // a finished task is never late
                    }
                    long days = ChronoUnit.DAYS.between(today, task.getDeadline());
                    DeadlineItem item = new DeadlineItem(task.getId(), task.getTitle(), task.getDeadline(), days,
                            board.getId(), board.getName(), column.getTitle());
                    if (days < 0) {
                        overdue.add(item);
                    } else if (days <= 7) {
                        thisWeek.add(item);
                    }
                }
            }
        }

        Comparator<DeadlineItem> byDeadline = Comparator.comparing(DeadlineItem::deadline);
        overdue.sort(byDeadline);
        thisWeek.sort(byDeadline);

        List<CountItem> columnCounts = perColumn.entrySet().stream()
                .map(e -> new CountItem(e.getKey(), e.getValue()))
                .toList();
        List<CountItem> priorityCounts = List.of(Priority.Critical, Priority.High, Priority.Medium, Priority.Low)
                .stream()
                .map(p -> new CountItem(p.name(), perPriority.getOrDefault(p, 0)))
                .toList();
        int progress = total == 0 ? 0 : Math.round(done * 100f / total);

        return new DashboardResponse(total, done, progress, columnCounts, priorityCounts, overdue, thisWeek);
    }
}
