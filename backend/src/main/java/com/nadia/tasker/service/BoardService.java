package com.nadia.tasker.service;

import com.nadia.tasker.dto.BoardDtos.BoardRequest;
import com.nadia.tasker.dto.BoardDtos.BoardResponse;
import com.nadia.tasker.dto.BoardDtos.BoardSummaryResponse;
import com.nadia.tasker.dto.BoardDtos.ColumnOrderRequest;
import com.nadia.tasker.dto.BoardDtos.ColumnRequest;
import com.nadia.tasker.dto.BoardDtos.ColumnResponse;
import com.nadia.tasker.entity.Board;
import com.nadia.tasker.entity.BoardColumn;
import com.nadia.tasker.exception.ApiException;
import com.nadia.tasker.repository.BoardRepository;
import com.nadia.tasker.repository.ColumnRepository;
import com.nadia.tasker.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BoardService {

    private final BoardRepository boards;
    private final ColumnRepository columns;
    private final UserRepository users;

    public BoardService(BoardRepository boards, ColumnRepository columns, UserRepository users) {
        this.boards = boards;
        this.columns = columns;
        this.users = users;
    }

    // A board that does not exist OR belongs to someone else gives the same 404.
    private Board owned(Long boardId, Long userId) {
        return boards.findByIdAndOwnerId(boardId, userId)
                .orElseThrow(() -> ApiException.notFound("Board not found"));
    }

    private BoardColumn ownedColumn(Long columnId, Long userId) {
        return columns.findOwned(columnId, userId)
                .orElseThrow(() -> ApiException.notFound("Column not found"));
    }

    private static BoardSummaryResponse summary(Board board) {
        int taskCount = board.getColumns().stream().mapToInt(c -> c.getTasks().size()).sum();
        return new BoardSummaryResponse(board.getId(), board.getName(), board.getColumns().size(), taskCount);
    }

    // ---------- Boards ----------

    @Transactional(readOnly = true)
    public List<BoardSummaryResponse> list(Long userId) {
        return boards.findByOwnerIdOrderByIdAsc(userId).stream().map(BoardService::summary).toList();
    }

    @Transactional
    public BoardResponse create(Long userId, BoardRequest request) {
        Board board = boards.save(new Board(request.name().trim(), users.getReferenceById(userId)));
        return Mapper.board(board);
    }

    @Transactional(readOnly = true)
    public BoardResponse get(Long userId, Long boardId) {
        return Mapper.board(owned(boardId, userId));
    }

    @Transactional
    public BoardSummaryResponse rename(Long userId, Long boardId, BoardRequest request) {
        Board board = owned(boardId, userId);
        board.setName(request.name().trim());
        return summary(board);
    }

    @Transactional
    public void delete(Long userId, Long boardId) {
        boards.delete(owned(boardId, userId));
    }

    /** "Clear board": removes every column and every task, the board itself stays. */
    @Transactional
    public void clear(Long userId, Long boardId) {
        owned(boardId, userId).getColumns().clear();
    }

    // ---------- Columns ----------

    @Transactional
    public ColumnResponse addColumn(Long userId, Long boardId, ColumnRequest request) {
        Board board = owned(boardId, userId);
        BoardColumn column = new BoardColumn(request.title().trim(), board.getColumns().size(), board);
        board.getColumns().add(column);
        columns.saveAndFlush(column);
        return Mapper.column(column);
    }

    @Transactional
    public ColumnResponse renameColumn(Long userId, Long columnId, ColumnRequest request) {
        BoardColumn column = ownedColumn(columnId, userId);
        column.setTitle(request.title().trim());
        return Mapper.column(column);
    }

    @Transactional
    public void deleteColumn(Long userId, Long columnId) {
        BoardColumn column = ownedColumn(columnId, userId);
        Board board = column.getBoard();
        board.getColumns().remove(column); // orphanRemoval deletes the column and its tasks

        List<BoardColumn> remaining = board.getColumns().stream()
                .sorted(Comparator.comparingInt(BoardColumn::getPosition))
                .toList();
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
    }

    /** The client sends all the column ids of the board in the new order. */
    @Transactional
    public List<ColumnResponse> reorderColumns(Long userId, Long boardId, ColumnOrderRequest request) {
        Board board = owned(boardId, userId);
        Map<Long, BoardColumn> byId = board.getColumns().stream()
                .collect(Collectors.toMap(BoardColumn::getId, Function.identity()));

        List<Long> ids = request.columnIds();
        if (ids.size() != byId.size() || !byId.keySet().equals(new HashSet<>(ids))) {
            throw ApiException.badRequest("columnIds must contain every column of the board exactly once");
        }
        for (int i = 0; i < ids.size(); i++) {
            byId.get(ids.get(i)).setPosition(i);
        }
        return board.getColumns().stream()
                .sorted(Comparator.comparingInt(BoardColumn::getPosition))
                .map(Mapper::column)
                .toList();
    }
}
