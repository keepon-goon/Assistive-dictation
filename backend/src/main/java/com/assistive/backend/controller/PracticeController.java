package com.assistive.backend.controller;

import com.assistive.backend.common.Result;
import com.assistive.backend.practice.PracticeService;
import com.assistive.backend.practice.ProcessInput;
import com.assistive.backend.practice.PracticeService.AnswerResult;
import com.assistive.backend.practice.PracticeService.Overview;
import com.assistive.backend.practice.PracticeService.SessionPage;
import com.assistive.backend.practice.PracticeService.SessionView;
import com.assistive.backend.practice.PracticeService.UnitView;
import com.assistive.backend.practice.PracticeService.WordView;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PracticeController {
    private final PracticeService practice;

    public PracticeController(PracticeService practice) {
        this.practice = practice;
    }

    @GetMapping("/vocabulary/units")
    public Result<List<UnitView>> units() {
        return Result.success(practice.units());
    }

    @GetMapping("/vocabulary/units/{unitId}/words")
    public Result<List<WordView>> words(@PathVariable long unitId) {
        return Result.success(practice.words(unitId));
    }

    @PostMapping("/practice/sessions")
    public Result<SessionView> start(@AuthenticationPrincipal Long userId, @Valid @RequestBody StartRequest request) {
        return Result.success(practice.start(userId, request.unitId()));
    }

    @GetMapping("/practice/sessions/{sessionId}")
    public Result<SessionView> session(@AuthenticationPrincipal Long userId, @PathVariable long sessionId) {
        return Result.success(practice.session(userId, sessionId));
    }

    @PostMapping("/practice/sessions/{sessionId}/items/{itemId}/answer")
    public Result<AnswerResult> answer(@AuthenticationPrincipal Long userId, @PathVariable long sessionId,
                                      @PathVariable long itemId, @RequestBody AnswerRequest request) {
        return Result.success(practice.answer(userId, sessionId, itemId, request.answer(), request.asrText(),
                ProcessInput.web(request.repeatCount(), request.pauseMs(), request.responseMs(), request.source())));
    }

    @GetMapping("/practice/sessions")
    public Result<SessionPage> sessions(@AuthenticationPrincipal Long userId,
                                        @RequestParam(defaultValue = "COMPLETED") String status,
                                        @RequestParam(defaultValue = "1") int page,
                                        @RequestParam(defaultValue = "12") int pageSize) {
        return Result.success(practice.sessions(userId, status, page, pageSize));
    }

    @GetMapping("/practice/overview")
    public Result<Overview> overview(@AuthenticationPrincipal Long userId) {
        return Result.success(practice.overview(userId));
    }

    @PostMapping("/practice/sessions/{sessionId}/transfer")
    public Result<SessionView> transfer(@AuthenticationPrincipal Long userId, @PathVariable long sessionId) {
        return Result.success(practice.transfer(userId, sessionId));
    }

    public record StartRequest(@NotNull @Positive Long unitId) {
    }

    public record AnswerRequest(String answer, String asrText, String source, Integer repeatCount, Long pauseMs,
                                 Long responseMs) {
    }
}
