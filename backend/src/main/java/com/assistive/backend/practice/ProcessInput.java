package com.assistive.backend.practice;

import java.util.Locale;

public record ProcessInput(String source, int repeatCount, Long pauseMs, Long responseMs) {
    public static ProcessInput web(Integer repeatCount, Long pauseMs, Long responseMs) {
        return of("WEB", repeatCount, pauseMs, responseMs);
    }

    public static ProcessInput web(Integer repeatCount, Long pauseMs, Long responseMs, String source) {
        return of(source, repeatCount, pauseMs, responseMs);
    }

    public static ProcessInput device(Integer repeatCount, Long pauseMs, Long responseMs) {
        return of("DEVICE", repeatCount, pauseMs, responseMs);
    }

    private static ProcessInput of(String source, Integer repeatCount, Long pauseMs, Long responseMs) {
        String normalized = source == null ? "WEB" : source.strip().toUpperCase(Locale.ROOT);
        if (!normalized.equals("DEVICE")) {
            normalized = "WEB";
        }
        int repeats = repeatCount == null ? 0 : Math.max(0, Math.min(repeatCount, 99));
        Long pause = pauseMs == null || pauseMs < 0 ? null : pauseMs;
        Long response = responseMs == null || responseMs < 0 ? null : responseMs;
        return new ProcessInput(normalized, repeats, pause, response);
    }
}
