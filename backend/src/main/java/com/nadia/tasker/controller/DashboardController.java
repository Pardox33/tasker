package com.nadia.tasker.controller;

import com.nadia.tasker.dto.DashboardDtos.DashboardResponse;
import com.nadia.tasker.security.AuthUser;
import com.nadia.tasker.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /** ?boardId=3 for one board, nothing for all the boards. */
    @GetMapping
    public DashboardResponse get(@AuthenticationPrincipal AuthUser user,
                                 @RequestParam(name = "boardId", required = false) Long boardId) {
        return dashboardService.get(user.id(), boardId);
    }
}
