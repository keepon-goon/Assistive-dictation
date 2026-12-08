package com.assistive.backend.practice;

import tools.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class PracticeQueryService {
    private static final ZoneId SHANGHAI = ZoneId.of("Asia/Shanghai");
    private static final int MAX_EVENTS = 100;
    private static final int MAX_PAYLOAD = 8000;

    private final JdbcClient jdbc;

    public PracticeQueryService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public int saveEvents(long userId, JsonNode body) {
        JsonNode events = body != null && body.isArray() ? body : body == null ? null : body.get("events");
        if (events == null || !events.isArray() || events.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请提供事件列表");
        }
        if (events.size() > MAX_EVENTS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "一次最多上报 100 条过程事件");
        }
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        int saved = 0;
        for (JsonNode event : events) {
            if (event == null || !event.isObject()) {
                continue;
            }
            String payload = event.toString();
            if (payload.length() > MAX_PAYLOAD) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "单条过程事件过长");
            }
            jdbc.sql("""
                    INSERT INTO practice_event (user_id, session_key, event_type, occurred_at, source, payload, created_at)
                    VALUES (:userId, :sessionKey, :eventType, :occurredAt, :source, :payload, :createdAt)
                    """).param("userId", userId).param("sessionKey", text(event, "sessionId", "session_id", "session"))
                    .param("eventType", limit(text(event, "type", "event", "eventType", "event_type"), 40, "unknown"))
                    .param("occurredAt", time(event)).param("source", source(event))
                    .param("payload", payload).param("createdAt", now).update();
            saved++;
        }
        if (saved == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "没有可保存的过程事件");
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<AttemptView> attempts(long userId) {
        return jdbc.sql("""
                SELECT i.id, s.id AS session_id, s.unit_name, i.expected_spelling, i.submitted_answer, i.correct,
                       i.elapsed_ms, i.response_ms, i.repeat_count, i.pause_ms, i.asr_text, i.source,
                       i.knowledge_code, COALESCE(k.name, i.knowledge_code) AS knowledge_name, i.answered_at
                FROM practice_item i
                JOIN practice_session s ON s.id = i.session_id
                LEFT JOIN practice_knowledge k ON k.code = i.knowledge_code
                WHERE s.user_id = :userId AND i.answered_at IS NOT NULL
                ORDER BY i.answered_at DESC, i.id DESC
                LIMIT 100
                """).param("userId", userId).query(AttemptRow.class).list().stream()
                .map(row -> new AttemptView(id(row.id()), id(row.sessionId()), row.unitName(), row.expectedSpelling(),
                        row.submittedAnswer(), Boolean.TRUE.equals(row.correct()), row.elapsedMs(), row.responseMs(),
                        row.repeatCount() == null ? 0 : row.repeatCount(), row.pauseMs(), row.asrText(),
                        row.source() == null ? "WEB" : row.source(), row.knowledgeCode(), row.knowledgeName(),
                        instant(row.answeredAt())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventView> events(long userId, String sessionKey) {
        String sql = """
                SELECT id, session_key, event_type, occurred_at, source, payload
                FROM practice_event
                WHERE user_id = :userId
                """ + (sessionKey == null || sessionKey.isBlank() ? "" : " AND session_key = :sessionKey ") + """
                ORDER BY id
                LIMIT 200
                """;
        var query = jdbc.sql(sql).param("userId", userId);
        if (sessionKey != null && !sessionKey.isBlank()) {
            query = query.param("sessionKey", sessionKey.strip());
        }
        return query.query(EventRow.class).list().stream()
                .map(row -> new EventView(id(row.id()), row.sessionKey(), row.eventType(), instant(row.occurredAt()),
                        row.source(), row.payload()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReportView report(long userId) {
        List<AttemptRow> rows = jdbc.sql("""
                SELECT i.id, s.id AS session_id, s.unit_name, i.expected_spelling, i.submitted_answer, i.correct,
                       i.elapsed_ms, i.response_ms, i.repeat_count, i.pause_ms, i.asr_text, i.source,
                       i.knowledge_code, COALESCE(k.name, i.knowledge_code) AS knowledge_name, i.answered_at
                FROM practice_item i
                JOIN practice_session s ON s.id = i.session_id
                LEFT JOIN practice_knowledge k ON k.code = i.knowledge_code
                WHERE s.user_id = :userId AND i.answered_at IS NOT NULL
                """).param("userId", userId).query(AttemptRow.class).list();
        Map<String, MutableConcept> concepts = new LinkedHashMap<>();
        long elapsedSum = 0;
        int elapsedCount = 0;
        int repeats = 0;
        int correct = 0;
        for (AttemptRow row : rows) {
            MutableConcept concept = concepts.computeIfAbsent(row.knowledgeCode(),
                    code -> new MutableConcept(code, row.knowledgeName()));
            concept.answered++;
            if (Boolean.TRUE.equals(row.correct())) {
                concept.correct++;
                correct++;
            } else if (row.expectedSpelling() != null && !concept.wrongWords.contains(row.expectedSpelling())) {
                concept.wrongWords.add(row.expectedSpelling());
            }
            if (row.elapsedMs() != null) {
                concept.elapsedSum += row.elapsedMs();
                concept.elapsedCount++;
                elapsedSum += row.elapsedMs();
                elapsedCount++;
            }
            int repeat = row.repeatCount() == null ? 0 : row.repeatCount();
            concept.repeats += repeat;
            repeats += repeat;
        }
        List<ConceptReport> conceptReports = concepts.values().stream()
                .map(concept -> new ConceptReport(concept.code, concept.name, concept.answered, concept.correct,
                        rate(concept.correct, concept.answered),
                        concept.elapsedCount == 0 ? null : concept.elapsedSum / concept.elapsedCount,
                        concept.answered == 0 ? 0 : (double) concept.repeats / concept.answered,
                        List.copyOf(concept.wrongWords)))
                .toList();
        return new ReportView(rows.size(), correct, rate(correct, rows.size()),
                elapsedCount == 0 ? null : elapsedSum / elapsedCount, repeats, conceptReports);
    }

    @Transactional(readOnly = true)
    public DeviceActivity deviceActivity(long userId) {
        LocalDateTime lastAnswer = oneTime(jdbc.sql("""
                SELECT MAX(i.answered_at) AS value
                FROM practice_item i JOIN practice_session s ON s.id = i.session_id
                WHERE s.user_id = :userId AND i.source = 'DEVICE' AND i.answered_at IS NOT NULL
                """).param("userId", userId));
        LocalDateTime start = LocalDate.now(SHANGHAI).atStartOfDay(SHANGHAI).withZoneSameInstant(ZoneOffset.UTC)
                .toLocalDateTime();
        int today = jdbc.sql("""
                SELECT COUNT(*)
                FROM practice_item i JOIN practice_session s ON s.id = i.session_id
                WHERE s.user_id = :userId AND i.source = 'DEVICE' AND i.answered_at >= :start
                """).param("userId", userId).param("start", start).query(Long.class).single().intValue();
        LocalDateTime lastEvent = oneTime(jdbc.sql("""
                SELECT MAX(COALESCE(occurred_at, created_at)) AS value FROM practice_event WHERE user_id = :userId
                """).param("userId", userId));
        return new DeviceActivity(instant(lastAnswer), today, instant(lastEvent),
                "这里显示最近一次设备作答和今天的设备作答数，不代表设备此刻在线。今天按北京时间计算。");
    }

    private static String text(JsonNode event, String... names) {
        for (String name : names) {
            JsonNode value = event.get(name);
            if (value != null && !value.isNull() && !value.asText().isBlank()) {
                return value.asText().strip();
            }
        }
        return "";
    }

    private static String limit(String value, int max, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        String clean = value.strip();
        return clean.length() <= max ? clean : clean.substring(0, max);
    }

    private static String source(JsonNode event) {
        String value = text(event, "source").toUpperCase();
        return value.equals("WEB") ? "WEB" : "DEVICE";
    }

    private static LocalDateTime time(JsonNode event) {
        String raw = text(event, "at", "timestamp", "occurredAt", "occurred_at", "time");
        if (raw.isBlank()) {
            return null;
        }
        try {
            return OffsetDateTime.parse(raw).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
            try {
                return LocalDateTime.parse(raw);
            } catch (DateTimeParseException ignoredAgain) {
                return null;
            }
        }
    }

    private static LocalDateTime oneTime(org.springframework.jdbc.core.simple.JdbcClient.StatementSpec query) {
        return query.query((rs, row) -> {
            java.sql.Timestamp value = rs.getTimestamp("value");
            return value == null ? null : value.toLocalDateTime();
        }).single();
    }

    private static double rate(int correct, int total) {
        return total == 0 ? 0 : Math.round(1000.0 * correct / total) / 10.0;
    }

    private static Instant instant(LocalDateTime value) {
        return value == null ? null : value.toInstant(ZoneOffset.UTC);
    }

    private static String id(long value) {
        return Long.toString(value);
    }

    public record AttemptView(String itemId, String sessionId, String unitName, String spelling, String answer,
                               boolean correct, Long elapsedMs, Long responseMs, int repeatCount, Long pauseMs,
                               String asrText, String source, String knowledgeCode, String knowledgeName,
                               Instant answeredAt) {
    }

    public record EventView(String id, String sessionKey, String eventType, Instant occurredAt, String source,
                             String payload) {
    }

    public record ConceptReport(String code, String name, int answered, int correct, double accuracy,
                                 Long avgElapsedMs, double avgRepeats, List<String> wrongWords) {
    }

    public record ReportView(int answered, int correct, double accuracy, Long avgElapsedMs, int totalRepeats,
                              List<ConceptReport> concepts) {
    }

    public record DeviceActivity(Instant lastDeviceAnswerAt, int deviceAnswersToday, Instant lastEventAt, String note) {
    }

    private record AttemptRow(long id, long sessionId, String unitName, String expectedSpelling, String submittedAnswer,
                               Boolean correct, Long elapsedMs, Long responseMs, Integer repeatCount, Long pauseMs,
                               String asrText, String source, String knowledgeCode, String knowledgeName,
                               LocalDateTime answeredAt) {
    }

    private record EventRow(long id, String sessionKey, String eventType, LocalDateTime occurredAt, String source,
                             String payload) {
    }

    private static final class MutableConcept {
        private final String code;
        private final String name;
        private int answered;
        private int correct;
        private long elapsedSum;
        private int elapsedCount;
        private int repeats;
        private final List<String> wrongWords = new ArrayList<>();

        private MutableConcept(String code, String name) {
            this.code = code;
            this.name = name;
        }
    }
}
