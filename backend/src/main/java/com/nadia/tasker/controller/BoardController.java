package com.nadia.tasker.controller;

import com.nadia.tasker.dto.BoardDtos.BoardRequest;
import com.nadia.tasker.dto.BoardDtos.BoardResponse;
import com.nadia.tasker.dto.BoardDtos.BoardSummaryResponse;
import com.nadia.tasker.dto.BoardDtos.ColumnOrderRequest;
import com.nadia.tasker.dto.BoardDtos.ColumnRequest;
import com.nadia.tasker.dto.BoardDtos.ColumnResponse;
import com.nadia.tasker.security.AuthUser;
import com.nadia.tasker.service.BoardService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BoardController {

    private final BoardService boardService;

    public BoardController(BoardService boardService) {
        this.boardService = boardService;
    }

    // ---------- Boards ----------

    @GetMapping("/boards")
    public List<BoardSummaryResponse> list(@AuthenticationPrincipal AuthUser user) {
        return boardService.list(user.id());
    }

    @PostMapping("/boards")
    @ResponseStatus(HttpStatus.CREATED)
    public BoardResponse create(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody BoardRequest request) {
        return boardService.create(user.id(), request);
    }

    @GetMapping("/boards/{id}")
    public BoardResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        return boardService.get(user.id(), id);
    }

    @PutMapping("/boards/{id}")
    public BoardSummaryResponse rename(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                                       @Valid @RequestBody BoardRequest request) {
        return boardService.rename(user.id(), id, request);
    }

    @DeleteMapping("/boards/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        boardService.delete(user.id(), id);
    }

    /** Clear board: removes all the columns (and their tasks). */
    @DeleteMapping("/boards/{id}/columns")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        boardService.clear(user.id(), id);
    }

    // ---------- Columns ----------

    @PostMapping("/boards/{id}/columns")
    @ResponseStatus(HttpStatus.CREATED)
    public ColumnResponse addColumn(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                                    @Valid @RequestBody ColumnRequest request) {
        return boardService.addColumn(user.id(), id, request);
    }

    @PutMapping("/boards/{id}/columns/order")
    public List<ColumnResponse> reorderColumns(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                                               @Valid @RequestBody ColumnOrderRequest request) {
        return boardService.reorderColumns(user.id(), id, request);
    }

    @PutMapping("/columns/{id}")
    public ColumnResponse renameColumn(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id,
                                       @Valid @RequestBody ColumnRequest request) {
        return boardService.renameColumn(user.id(), id, request);
    }

    @DeleteMapping("/columns/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteColumn(@AuthenticationPrincipal AuthUser user, @PathVariable("id") Long id) {
        boardService.deleteColumn(user.id(), id);
    }
}
