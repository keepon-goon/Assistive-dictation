package com.assistive.backend.controller;

import com.assistive.backend.common.Result;
import com.assistive.backend.config.DeviceProperties;
import com.assistive.backend.practice.PracticeQueryService;
import com.assistive.backend.practice.PracticeService;
import com.assistive.backend.practice.ProcessInput;
import tools.jackson.databind.JsonNode;
import com.assistive.backend.practice.PracticeService.AnswerResult;
import com.assistive.backend.practice.PracticeService.SessionView;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/device")
public class DevicePracticeController {
    private final PracticeService practice;
    private final PracticeQueryService queries;
    private final DeviceProperties device;

    public DevicePracticeController(PracticeService practice, PracticeQueryService queries, DeviceProperties device) {
        this.practice = practice;
        this.queries = queries;
        this.device = device;
    }

    @PostMapping("/sessions")
    public Result<SessionView> start(@AuthenticationPrincipal Long userId,
                                      @RequestBody(required = false) StartRequest request) {
        long unitId = request != null && request.unitId() != null ? request.unitId() : device.getUnitId();
        return Result.success(practice.start(userId, unitId, 1));
    }

    @PostMapping("/sessions/{sessionId}/items/{itemId}/answer")
    public Result<AnswerResult> answer(@AuthenticationPrincipal Long userId, @PathVariable long sessionId,
                                        @PathVariable long itemId, @RequestBody AnswerRequest request) {
        String answer = request == null ? null : request.answer();
        String asrText = request == null ? null : request.asrText();
        ProcessInput signals = request == null
                ? ProcessInput.device(null, null, null)
                : ProcessInput.device(request.repeatCount(), request.pauseMs(), request.responseMs());
        return Result.success(practice.answer(userId, sessionId, itemId, answer, asrText, signals));
    }

    @PostMapping("/events")
    public Result<java.util.Map<String, Integer>> events(@AuthenticationPrincipal Long userId, @RequestBody JsonNode body) {
        return Result.success(java.util.Map.of("saved", queries.saveEvents(userId, body)));
    }

    public record StartRequest(Long unitId) {
    }

    public record AnswerRequest(String answer, String asrText, Integer repeatCount, Long pauseMs, Long responseMs) {
    }
}
