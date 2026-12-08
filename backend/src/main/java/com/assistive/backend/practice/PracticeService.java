package com.assistive.backend.practice;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
@Transactional
public class PracticeService {
    private static final String IN_PROGRESS = "IN_PROGRESS";
    private static final String COMPLETED = "COMPLETED";
    private static final String SILENT_E = "silent_e";
    private static final int WORDS_PER_ROUND = 3;
    private static final String SESSION_LIST = """
            SELECT s.id, s.unit_name, s.status, s.created_at, s.completed_at, s.source_session_id,
                   COUNT(i.id) AS total_items, COALESCE(SUM(i.correct = TRUE), 0) AS correct_count,
                   COUNT(i.answered_at) AS answered_count
            FROM practice_session s JOIN practice_item i ON i.session_id = s.id
            WHERE s.user_id = :userId AND s.status = :status
            GROUP BY s.id
            ORDER BY COALESCE(s.completed_at, s.created_at) DESC, s.id DESC
            LIMIT :limit OFFSET :offset
            """;

    private final JdbcClient jdbc;

    public PracticeService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<UnitView> units() {
        return jdbc.sql("""
                SELECT u.id, u.name, u.description, COUNT(w.id) AS word_count
                FROM practice_unit u LEFT JOIN practice_word w ON w.unit_id = u.id AND w.enabled = TRUE
                GROUP BY u.id, u.name, u.description, u.sort_order
                ORDER BY u.sort_order, u.id
                """).query(UnitRow.class).list().stream()
                .map(unit -> new UnitView(id(unit.id()), unit.name(), unit.description(), unit.wordCount()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WordView> words(long unitId) {
        unitName(unitId);
        return wordsForUnit(unitId).stream()
                .map(word -> new WordView(id(word.id()), word.spelling(), word.meaning(),
                        word.prompt().replace("___", word.spelling())))
                .toList();
    }

    public SessionView start(long userId, long unitId) {
        return start(userId, unitId, WORDS_PER_ROUND);
    }

    public SessionView start(long userId, long unitId, int wordsPerRound) {
        String name = unitName(unitId);
        List<WordRow> words = wordsForUnit(unitId);
        if (words.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "这个单元暂时没有可练习的单词");
        }
        int perRound = wordsPerRound < 1 ? WORDS_PER_ROUND : Math.min(wordsPerRound, WORDS_PER_ROUND);
        long completedRounds = jdbc.sql("""
                SELECT COUNT(*) FROM practice_session
                WHERE user_id = :userId AND unit_id = :unitId AND status = 'COMPLETED' AND source_session_id IS NULL
                """).param("userId", userId).param("unitId", unitId).query(Long.class).single();
        int groups = (words.size() + perRound - 1) / perRound;
        int offset = (int) (completedRounds % groups) * perRound;
        List<WordRow> round = words.subList(offset, Math.min(offset + perRound, words.size()));
        return view(create(userId, unitId, name, round, null));
    }

    public SessionView session(long userId, long sessionId) {
        return view(ownedSession(userId, sessionId));
    }

    public AnswerResult answer(long userId, long sessionId, long itemId, String submitted) {
        return answer(userId, sessionId, itemId, submitted, null);
    }

    public AnswerResult answer(long userId, long sessionId, long itemId, String submitted, String asrText) {
        return answer(userId, sessionId, itemId, submitted, asrText, ProcessInput.web(null, null, null));
    }

    public AnswerResult answer(long userId, long sessionId, long itemId, String submitted, String asrText,
                                ProcessInput process) {
        if (submitted == null || submitted.length() > 128 || !normalize(submitted).matches("[a-z]{1,64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请输入一个英文单词");
        }
        String heard = asrText == null ? null : asrText.strip();
        if (heard != null && heard.length() > 255) {
            heard = heard.substring(0, 255);
        }
        SessionRow session = ownedSession(userId, sessionId);
        List<ItemRow> items = items(sessionId);
        ItemRow item = items.stream().filter(row -> row.id() == itemId).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这道题"));
        if (item.answeredAt() != null) {
            if (normalize(item.submittedAnswer()).equals(normalize(submitted))) {
                return new AnswerResult(feedback(item), session.status());
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "这道题已经提交");
        }
        ItemRow current = current(items);
        if (current == null || current.id() != itemId || item.openedAt() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "请先打开当前题目");
        }
        LocalDateTime now = now();
        long elapsed = Duration.between(item.openedAt(), now).toMillis();
        boolean correct = item.expectedSpelling().equals(normalize(submitted));
        ProcessInput signals = process == null ? ProcessInput.web(null, null, null) : process;
        Long response = signals.responseMs() == null ? elapsed : signals.responseMs();
        jdbc.sql("""
                UPDATE practice_item
                SET submitted_answer = :answer, asr_text = :asr, correct = :correct, answered_at = :now,
                    elapsed_ms = :elapsed, source = :source, repeat_count = :repeats,
                    pause_ms = :pause, response_ms = :response
                WHERE id = :itemId
                """).param("answer", submitted).param("asr", heard).param("correct", correct).param("now", now)
                .param("elapsed", elapsed).param("source", signals.source()).param("repeats", signals.repeatCount())
                .param("pause", signals.pauseMs()).param("response", response).param("itemId", itemId).update();

        boolean finished = items.stream().filter(row -> row.answeredAt() == null).count() == 1;
        if (finished) {
            jdbc.sql("""
                    UPDATE practice_session SET status = 'COMPLETED', completed_at = :now WHERE id = :sessionId
                    """).param("now", now).param("sessionId", sessionId).update();
        }
        ItemResult result = new ItemResult(id(item.id()), item.position(), item.prompt(), submitted,
                item.expectedSpelling(), correct, elapsed,
                suggestion(item.knowledgeCode(), item.expectedSpelling(), submitted), heard,
                signals.source(), signals.repeatCount(), signals.pauseMs(), response);
        return new AnswerResult(result, finished ? COMPLETED : IN_PROGRESS);
    }

    @Transactional(readOnly = true)
    public SessionPage sessions(long userId, String status, int page, int pageSize) {
        if ((!COMPLETED.equals(status) && !IN_PROGRESS.equals(status))
                || page < 1 || pageSize < 1 || pageSize > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "练习记录查询条件有误");
        }
        long total = jdbc.sql("SELECT COUNT(*) FROM practice_session WHERE user_id = :userId AND status = :status")
                .param("userId", userId).param("status", status).query(Long.class).single();
        return new SessionPage(sessionRows(userId, status, pageSize, (long) (page - 1) * pageSize),
                total, page, pageSize);
    }

    @Transactional(readOnly = true)
    public Overview overview(long userId) {
        Totals totals = jdbc.sql("""
                SELECT COUNT(DISTINCT s.id) AS session_count, COUNT(i.id) AS answered_count,
                       COALESCE(SUM(i.correct = TRUE), 0) AS correct_count
                FROM practice_session s JOIN practice_item i ON i.session_id = s.id
                WHERE s.user_id = :userId AND s.status = 'COMPLETED' AND s.source_session_id IS NULL
                """).param("userId", userId).query(Totals.class).single();
        Summary active = sessionRows(userId, IN_PROGRESS, 1, 0).stream().findFirst().orElse(null);
        return new Overview(totals.sessionCount(), totals.answeredCount(), totals.correctCount(),
                active, sessionRows(userId, COMPLETED, 4, 0));
    }

    public SessionView transfer(long userId, long sessionId) {
        SessionRow source = ownedSession(userId, sessionId);
        if (!COMPLETED.equals(source.status()) || source.sourceSessionId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "当前练习无法发起补练");
        }
        Optional<Long> existing = transferId(sessionId);
        if (existing.isPresent()) {
            return view(ownedSession(userId, existing.get()));
        }
        WordRow word = transferWord(source.unitId(), items(sessionId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "目前没有可用的同知识点补练题"));
        return view(create(userId, source.unitId(), source.unitName(), List.of(word), sessionId));
    }

    private String unitName(long unitId) {
        return jdbc.sql("SELECT name FROM practice_unit WHERE id = :unitId")
                .param("unitId", unitId).query(String.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这个词表单元"));
    }

    private List<WordRow> wordsForUnit(long unitId) {
        return jdbc.sql("""
                SELECT id, spelling, meaning, prompt, knowledge_code
                FROM practice_word WHERE unit_id = :unitId AND enabled = TRUE ORDER BY sort_order, id
                """).param("unitId", unitId).query(WordRow.class).list();
    }

    private SessionRow create(long userId, long unitId, String unitName, List<WordRow> words, Long sourceId) {
        LocalDateTime created = now();
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("""
                INSERT INTO practice_session (user_id, unit_id, unit_name, created_at, source_session_id)
                VALUES (:userId, :unitId, :unitName, :created, :sourceId)
                """).param("userId", userId).param("unitId", unitId).param("unitName", unitName)
                .param("created", created).param("sourceId", sourceId).update(key, "id");
        long sessionId = key.getKey().longValue();
        int position = 1;
        for (WordRow word : words) {
            jdbc.sql("""
                    INSERT INTO practice_item
                        (session_id, word_id, position, prompt, expected_spelling, knowledge_code)
                    VALUES (:sessionId, :wordId, :position, :prompt, :spelling, :knowledgeCode)
                    """).param("sessionId", sessionId).param("wordId", word.id()).param("position", position++)
                    .param("prompt", word.meaning() + "\n" + word.prompt()).param("spelling", word.spelling())
                    .param("knowledgeCode", word.knowledgeCode()).update();
        }
        return new SessionRow(sessionId, unitId, unitName, IN_PROGRESS, created, null, sourceId);
    }

    private SessionRow ownedSession(long userId, long sessionId) {
        return jdbc.sql("""
                SELECT id, unit_id, unit_name, status, created_at, completed_at, source_session_id
                FROM practice_session WHERE id = :sessionId AND user_id = :userId FOR UPDATE
                """).param("sessionId", sessionId).param("userId", userId).query(SessionRow.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这轮练习"));
    }

    private List<ItemRow> items(long sessionId) {
        return jdbc.sql("""
                SELECT id, word_id, position, prompt, expected_spelling, knowledge_code, opened_at,
                       submitted_answer, correct, answered_at, elapsed_ms, asr_text,
                       source, repeat_count, pause_ms, response_ms
                FROM practice_item WHERE session_id = :sessionId ORDER BY position
                """).param("sessionId", sessionId).query(ItemRow.class).list();
    }

    private SessionView view(SessionRow session) {
        List<ItemRow> items = items(session.id());
        ItemRow current = current(items);
        CurrentItem currentView = null;
        if (current != null) {
            if (current.openedAt() == null) {
                jdbc.sql("UPDATE practice_item SET opened_at = :now WHERE id = :itemId")
                        .param("now", now()).param("itemId", current.id()).update();
            }
            currentView = new CurrentItem(id(current.id()), current.position(), current.prompt());
        }
        List<ItemResult> answers = items.stream().filter(item -> item.answeredAt() != null)
                .map(PracticeService::feedback).toList();
        int correct = (int) answers.stream().filter(ItemResult::correct).count();
        Long transferId = null;
        boolean transferAvailable = false;
        if (COMPLETED.equals(session.status()) && session.sourceSessionId() == null) {
            transferId = transferId(session.id()).orElse(null);
            transferAvailable = transferId == null && transferWord(session.unitId(), items).isPresent();
        }
        return new SessionView(id(session.id()), session.unitName(), session.status(), time(session.createdAt()),
                time(session.completedAt()), id(session.sourceSessionId()), items.size(), correct,
                currentView, answers, transferAvailable, id(transferId));
    }

    private Optional<Long> transferId(long sourceId) {
        return jdbc.sql("SELECT id FROM practice_session WHERE source_session_id = :sourceId")
                .param("sourceId", sourceId).query(Long.class).optional();
    }

    private Optional<WordRow> transferWord(long unitId, List<ItemRow> items) {
        boolean hasSuggestion = items.stream().anyMatch(item -> suggestion(
                item.knowledgeCode(), item.expectedSpelling(), item.submittedAnswer()) != null);
        if (!hasSuggestion) {
            return Optional.empty();
        }
        List<Long> usedWords = items.stream().map(ItemRow::wordId).toList();
        return wordsForUnit(unitId).stream()
                .filter(word -> SILENT_E.equals(word.knowledgeCode()) && !usedWords.contains(word.id()))
                .findFirst();
    }

    private List<Summary> sessionRows(long userId, String status, int limit, long offset) {
        return jdbc.sql(SESSION_LIST).param("userId", userId).param("status", status)
                .param("limit", limit).param("offset", offset).query(SummaryRow.class).list().stream()
                .map(row -> new Summary(id(row.id()), row.unitName(), row.status(), time(row.createdAt()),
                        time(row.completedAt()), id(row.sourceSessionId()), row.totalItems(),
                        row.correctCount(), row.answeredCount()))
                .toList();
    }

    private static ItemRow current(List<ItemRow> items) {
        return items.stream().filter(item -> item.answeredAt() == null).findFirst().orElse(null);
    }

    private static ItemResult feedback(ItemRow item) {
        return new ItemResult(id(item.id()), item.position(), item.prompt(), item.submittedAnswer(),
                item.expectedSpelling(), item.correct(), item.elapsedMs(),
                suggestion(item.knowledgeCode(), item.expectedSpelling(), item.submittedAnswer()),
                item.asrText(), item.source(), item.repeatCount() == null ? 0 : item.repeatCount(),
                item.pauseMs(), item.responseMs());
    }

    private static String suggestion(String knowledge, String spelling, String answer) {
        if (answer != null && SILENT_E.equals(knowledge) && spelling.equals(normalize(answer) + "e")) {
            return "检查词尾是否漏写 e。词尾的 e 通常不发音，但仍要写出来。";
        }
        return null;
    }

    private static String normalize(String answer) {
        return answer.strip().toLowerCase(Locale.ROOT);
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private static Instant time(LocalDateTime value) {
        return value == null ? null : value.toInstant(ZoneOffset.UTC);
    }

    private static String id(Long value) {
        return value == null ? null : value.toString();
    }

    public record UnitView(String id, String name, String description, int wordCount) {
    }

    public record WordView(String id, String spelling, String meaning, String example) {
    }

    public record CurrentItem(String itemId, int position, String prompt) {
    }

    public record ItemResult(String itemId, int position, String prompt, String submittedAnswer,
                             String expectedSpelling, boolean correct, long elapsedMs, String suggestion,
                             String asrText, String source, int repeatCount, Long pauseMs, Long responseMs) {
    }

    public record AnswerResult(ItemResult item, String status) {
    }

    public record SessionView(String sessionId, String unitName, String status, Instant createdAt, Instant completedAt,
                              String sourceSessionId, int totalItems, int correctCount, CurrentItem currentItem,
                              List<ItemResult> answeredItems, boolean transferAvailable, String transferSessionId) {
    }

    public record Summary(String sessionId, String unitName, String status, Instant createdAt, Instant completedAt,
                          String sourceSessionId, int totalItems, int correctCount, int answeredCount) {
    }

    public record SessionPage(List<Summary> sessions, long total, int page, int pageSize) {
    }

    public record Overview(int sessionCount, int answeredCount, int correctCount, Summary activeSession,
                           List<Summary> recentSessions) {
    }

    private record UnitRow(long id, String name, String description, int wordCount) {
    }

    private record WordRow(long id, String spelling, String meaning, String prompt, String knowledgeCode) {
    }

    private record SessionRow(long id, long unitId, String unitName, String status, LocalDateTime createdAt,
                              LocalDateTime completedAt, Long sourceSessionId) {
    }

    private record ItemRow(long id, long wordId, int position, String prompt, String expectedSpelling,
                           String knowledgeCode, LocalDateTime openedAt, String submittedAnswer, Boolean correct,
                           LocalDateTime answeredAt, Long elapsedMs, String asrText, String source,
                           Integer repeatCount, Long pauseMs, Long responseMs) {
    }

    private record SummaryRow(long id, String unitName, String status, LocalDateTime createdAt,
                              LocalDateTime completedAt, Long sourceSessionId, int totalItems,
                              int correctCount, int answeredCount) {
    }

    private record Totals(int sessionCount, int answeredCount, int correctCount) {
    }
}
