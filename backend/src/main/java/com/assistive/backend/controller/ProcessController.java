package com.assistive.backend.controller;

import com.assistive.backend.common.Result;
import com.assistive.backend.practice.PracticeQueryService;
import com.assistive.backend.practice.PracticeQueryService.AttemptView;
import com.assistive.backend.practice.PracticeQueryService.DeviceActivity;
import com.assistive.backend.practice.PracticeQueryService.EventView;
import com.assistive.backend.practice.PracticeQueryService.ReportView;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/practice")
public class ProcessController {
    private final PracticeQueryService queries;

    public ProcessController(PracticeQueryService queries) {
        this.queries = queries;
    }

    @GetMapping("/attempts")
    public Result<List<AttemptView>> attempts(@AuthenticationPrincipal Long userId) {
        return Result.success(queries.attempts(userId));
    }

    @GetMapping("/events")
    public Result<List<EventView>> events(@AuthenticationPrincipal Long userId,
                                           @RequestParam(required = false) String sessionKey) {
        return Result.success(queries.events(userId, sessionKey));
    }

    @GetMapping("/report")
    public Result<ReportView> report(@AuthenticationPrincipal Long userId) {
        return Result.success(queries.report(userId));
    }

    @GetMapping("/device-activity")
    public Result<DeviceActivity> deviceActivity(@AuthenticationPrincipal Long userId) {
        return Result.success(queries.deviceActivity(userId));
    }
}
