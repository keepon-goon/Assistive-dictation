package com.assistive.backend.practice;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class ContentService {
    private final JdbcClient jdbc;

    public ContentService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<CatalogWord> words() {
        return jdbc.sql("""
                SELECT w.id, w.unit_id, u.name AS unit_name, w.spelling, w.meaning, w.prompt,
                       w.knowledge_code, COALESCE(k.name, w.knowledge_code) AS knowledge_name,
                       w.enabled, w.sort_order
                FROM practice_word w
                JOIN practice_unit u ON u.id = w.unit_id
                LEFT JOIN practice_knowledge k ON k.code = w.knowledge_code
                ORDER BY u.sort_order, w.sort_order, w.id
                """).query(CatalogWord.class).list();
    }

    public CatalogWord createWord(WordWrite request) {
        WordWrite clean = clean(request, true);
        ensureUnit(clean.unitId());
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("""
                INSERT INTO practice_word (unit_id, spelling, meaning, prompt, knowledge_code, sort_order, enabled)
                VALUES (:unitId, :spelling, :meaning, :prompt, :knowledge, :sortOrder, :enabled)
                """).param("unitId", clean.unitId()).param("spelling", clean.spelling())
                .param("meaning", clean.meaning()).param("prompt", clean.prompt())
                .param("knowledge", clean.knowledgeCode()).param("sortOrder", clean.sortOrder())
                .param("enabled", clean.enabled()).update(key, "id");
        return word(key.getKey().longValue());
    }

    public CatalogWord updateWord(long id, WordWrite request) {
        word(id);
        WordWrite clean = clean(request, true);
        ensureUnit(clean.unitId());
        jdbc.sql("""
                UPDATE practice_word
                SET unit_id = :unitId, spelling = :spelling, meaning = :meaning, prompt = :prompt,
                    knowledge_code = :knowledge, sort_order = :sortOrder, enabled = :enabled
                WHERE id = :id
                """).param("unitId", clean.unitId()).param("spelling", clean.spelling())
                .param("meaning", clean.meaning()).param("prompt", clean.prompt())
                .param("knowledge", clean.knowledgeCode()).param("sortOrder", clean.sortOrder())
                .param("enabled", clean.enabled()).param("id", id).update();
        return word(id);
    }

    public String removeWord(long id) {
        word(id);
        long used = jdbc.sql("SELECT COUNT(*) FROM practice_item WHERE word_id = :id")
                .param("id", id).query(Long.class).single();
        if (used > 0) {
            jdbc.sql("UPDATE practice_word SET enabled = FALSE WHERE id = :id").param("id", id).update();
            return "disabled";
        }
        jdbc.sql("DELETE FROM practice_word WHERE id = :id").param("id", id).update();
        return "deleted";
    }

    @Transactional(readOnly = true)
    public List<KnowledgeView> knowledge() {
        List<KnowledgeRow> rows = jdbc.sql("""
                SELECT k.code, k.name, k.description, k.error_notes, k.enabled,
                       (SELECT COUNT(*) FROM practice_word w WHERE w.knowledge_code = k.code) AS word_count
                FROM practice_knowledge k
                ORDER BY k.code
                """).query(KnowledgeRow.class).list();
        return rows.stream().map(row -> new KnowledgeView(row.code(), row.name(), row.description(), row.errorNotes(),
                row.enabled(), row.wordCount(), spellings(row.code()))).toList();
    }

    public KnowledgeView saveKnowledge(String code, KnowledgeWrite request, boolean creating) {
        String cleanCode = code(code);
        KnowledgeWrite clean = cleanKnowledge(request);
        boolean exists = jdbc.sql("SELECT COUNT(*) FROM practice_knowledge WHERE code = :code")
                .param("code", cleanCode).query(Long.class).single() > 0;
        if (creating && exists) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "这个知识点已经存在");
        }
        if (!creating && !exists) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这个知识点");
        }
        if (creating) {
            jdbc.sql("""
                    INSERT INTO practice_knowledge (code, name, description, error_notes, enabled)
                    VALUES (:code, :name, :description, :notes, :enabled)
                    """).param("code", cleanCode).param("name", clean.name()).param("description", clean.description())
                    .param("notes", clean.errorNotes()).param("enabled", clean.enabled()).update();
        } else {
            jdbc.sql("""
                    UPDATE practice_knowledge
                    SET name = :name, description = :description, error_notes = :notes, enabled = :enabled
                    WHERE code = :code
                    """).param("name", clean.name()).param("description", clean.description())
                    .param("notes", clean.errorNotes()).param("enabled", clean.enabled()).param("code", cleanCode).update();
        }
        return knowledge().stream().filter(item -> item.code().equals(cleanCode)).findFirst().orElseThrow();
    }

    public void deleteKnowledge(String code) {
        String cleanCode = code(code);
        long words = jdbc.sql("SELECT COUNT(*) FROM practice_word WHERE knowledge_code = :code")
                .param("code", cleanCode).query(Long.class).single();
        if (words > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "还有单词在用这个知识点，不能删除");
        }
        int updated = jdbc.sql("DELETE FROM practice_knowledge WHERE code = :code")
                .param("code", cleanCode).update();
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这个知识点");
        }
    }

    private List<String> spellings(String code) {
        return jdbc.sql("SELECT spelling FROM practice_word WHERE knowledge_code = :code ORDER BY sort_order, id")
                .param("code", code).query(String.class).list();
    }

    private CatalogWord word(long id) {
        return jdbc.sql("""
                SELECT w.id, w.unit_id, u.name AS unit_name, w.spelling, w.meaning, w.prompt,
                       w.knowledge_code, COALESCE(k.name, w.knowledge_code) AS knowledge_name,
                       w.enabled, w.sort_order
                FROM practice_word w
                JOIN practice_unit u ON u.id = w.unit_id
                LEFT JOIN practice_knowledge k ON k.code = w.knowledge_code
                WHERE w.id = :id
                """).param("id", id).query(CatalogWord.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这个单词"));
    }

    private void ensureUnit(long unitId) {
        long count = jdbc.sql("SELECT COUNT(*) FROM practice_unit WHERE id = :id")
                .param("id", unitId).query(Long.class).single();
        if (count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "找不到这个词表单元");
        }
    }

    private static WordWrite clean(WordWrite request, boolean require) {
        if (request == null || request.unitId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请选择单元");
        }
        String spelling = request.spelling() == null ? "" : request.spelling().strip().toLowerCase(Locale.ROOT);
        String meaning = request.meaning() == null ? "" : request.meaning().strip();
        String prompt = request.prompt() == null ? "" : request.prompt().strip();
        String knowledge = request.knowledgeCode() == null ? "" : request.knowledgeCode().strip().toLowerCase(Locale.ROOT);
        if (require && (!spelling.matches("[a-z]{1,64}") || meaning.isEmpty() || meaning.length() > 160
                || prompt.isEmpty() || prompt.length() > 255 || !knowledge.matches("[a-z0-9_]{1,32}"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "单词、释义、例句或知识点格式不正确");
        }
        int sort = request.sortOrder() == null ? 0 : request.sortOrder();
        boolean enabled = request.enabled() == null || request.enabled();
        return new WordWrite(request.unitId(), spelling, meaning, prompt, knowledge, sort, enabled);
    }

    private static KnowledgeWrite cleanKnowledge(KnowledgeWrite request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请填写知识点");
        }
        String name = request.name() == null ? "" : request.name().strip();
        String description = request.description() == null ? "" : request.description().strip();
        String notes = request.errorNotes() == null ? "" : request.errorNotes().strip();
        if (name.isEmpty() || name.length() > 80 || description.length() > 500 || notes.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "知识点名称或说明太长");
        }
        return new KnowledgeWrite(name, description, notes, request.enabled() == null || request.enabled());
    }

    private static String code(String code) {
        String clean = code == null ? "" : code.strip().toLowerCase(Locale.ROOT);
        if (!clean.matches("[a-z0-9_]{1,32}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "知识点代码只能用小写字母、数字和下划线");
        }
        return clean;
    }

    public record CatalogWord(long id, long unitId, String unitName, String spelling, String meaning, String prompt,
                               String knowledgeCode, String knowledgeName, boolean enabled, int sortOrder) {
    }

    public record WordWrite(Long unitId, String spelling, String meaning, String prompt, String knowledgeCode,
                             Integer sortOrder, Boolean enabled) {
    }

    public record KnowledgeWrite(String name, String description, String errorNotes, Boolean enabled) {
    }

    public record KnowledgeView(String code, String name, String description, String errorNotes, boolean enabled,
                                 int wordCount, List<String> words) {
    }

    private record KnowledgeRow(String code, String name, String description, String errorNotes, boolean enabled,
                                 int wordCount) {
    }
}
