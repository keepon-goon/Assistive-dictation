package com.assistive.backend.practice;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProcessDataTests {
    private static final String DEVICE_TOKEN = "test-device-token";

    @LocalServerPort
    int port;

    @Autowired
    JdbcClient jdbc;

    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient http = HttpClient.newHttpClient();
    private String jwt;

    @BeforeEach
    void resetDemoPractice() throws Exception {
        Long userId = jdbc.sql("SELECT id FROM sys_user WHERE username = 'device-demo'")
                .query(Long.class).optional().orElseThrow();
        jdbc.sql("DELETE FROM practice_event WHERE user_id = :userId").param("userId", userId).update();
        jdbc.sql("""
                DELETE i FROM practice_item i
                INNER JOIN practice_session s ON s.id = i.session_id
                WHERE s.user_id = :userId
                """).param("userId", userId).update();
        jdbc.sql("DELETE FROM practice_session WHERE user_id = :userId AND source_session_id IS NOT NULL")
                .param("userId", userId).update();
        jdbc.sql("DELETE FROM practice_session WHERE user_id = :userId").param("userId", userId).update();
        jdbc.sql("DELETE FROM practice_word WHERE spelling = 'zztest'").update();
        HttpResult login = post("/auth/login",
                "{\"username\":\"device-demo\",\"password\":\"test-device-pass\"}", Map.of());
        assertEquals(200, login.status());
        jwt = login.body().path("data").path("token").asText();
    }

    @Test
    void webAnswerStoresProcessFieldsAndReportReadsThem() throws Exception {
        HttpResult started = post("/api/practice/sessions", "{\"unitId\":1}", auth());
        assertEquals(200, started.status(), started.body().toString());
        String sessionId = started.body().path("data").path("sessionId").asText();
        String itemId = started.body().path("data").path("currentItem").path("itemId").asText();
        String body = json.writeValueAsString(Map.of(
                "answer", "mak",
                "asrText", "M A K",
                "source", "WEB",
                "repeatCount", 2,
                "pauseMs", 450,
                "responseMs", 8200));
        HttpResult graded = post("/api/practice/sessions/" + sessionId + "/items/" + itemId + "/answer", body, auth());
        assertEquals(200, graded.status(), graded.body().toString());
        assertFalse(graded.body().path("data").path("item").path("correct").asBoolean());
        assertEquals("make", graded.body().path("data").path("item").path("expectedSpelling").asText());
        assertEquals(2, graded.body().path("data").path("item").path("repeatCount").asInt());
        assertEquals("WEB", graded.body().path("data").path("item").path("source").asText());

        Integer repeats = jdbc.sql("SELECT repeat_count FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(Integer.class).single();
        Long pause = jdbc.sql("SELECT pause_ms FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(Long.class).single();
        String heard = jdbc.sql("SELECT asr_text FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(String.class).single();
        assertEquals(2, repeats);
        assertEquals(450L, pause);
        assertEquals("M A K", heard);

        HttpResult report = get("/api/practice/report", auth());
        assertEquals(200, report.status());
        assertTrue(report.body().path("data").path("answered").asInt() >= 1);
        assertTrue(report.body().path("data").toString().contains("silent_e"));
        HttpResult attempts = get("/api/practice/attempts", auth());
        assertEquals(itemId, attempts.body().path("data").get(0).path("itemId").asText());
        assertEquals(2, attempts.body().path("data").get(0).path("repeatCount").asInt());
    }

    @Test
    void deviceEventsRequireTokenAndKeepUnknownFields() throws Exception {
        HttpResult missing = post("/api/device/events", "{\"events\":[]}", Map.of());
        assertEquals(401, missing.status());
        HttpResult wrong = post("/api/device/events", "{\"events\":[]}", Map.of("X-Device-Token", "nope"));
        assertEquals(401, wrong.status());
        assertEquals("设备令牌无效", wrong.body().path("message").asText());

        String events = """
                {"events":[{"type":"word_played","sessionId":"4e600656","word":"cat","at":"2026-12-08T12:00:00Z","note":"原话保留"},
                {"event":"repeat","session_id":"4e600656","mystery":true},
                {"type":"stop","sessionId":"4e600656"}]}
                """;
        HttpResult saved = post("/api/device/events", events, Map.of("X-Device-Token", DEVICE_TOKEN));
        assertEquals(200, saved.status(), saved.body().toString());
        assertEquals(3, saved.body().path("data").path("saved").asInt());

        HttpResult listed = get("/api/practice/events?sessionKey=4e600656", auth());
        assertEquals(200, listed.status(), listed.body().toString());
        assertEquals(3, listed.body().path("data").size());
        assertEquals("word_played", listed.body().path("data").get(0).path("eventType").asText());
        assertTrue(listed.body().path("data").get(0).path("payload").asText().contains("原话保留"));
        assertTrue(listed.body().path("data").get(1).path("payload").asText().contains("mystery"));
        assertEquals("4e600656", listed.body().path("data").get(2).path("sessionKey").asText());
    }

    @Test
    void catalogAndKnowledgeComeFromTheDatabase() throws Exception {
        HttpResult words = get("/api/vocabulary/catalog", auth());
        assertEquals(200, words.status());
        assertTrue(words.body().path("data").toString().contains("make"));
        HttpResult knowledge = get("/api/knowledge", auth());
        assertTrue(knowledge.body().path("data").toString().contains("词尾不发音的 e"));

        String created = """
                {"unitId":1,"spelling":"zztest","meaning":"测试","prompt":"This is a ___.","knowledgeCode":"silent_e","sortOrder":99,"enabled":true}
                """;
        HttpResult word = post("/api/vocabulary/words", created, auth());
        assertEquals(200, word.status(), word.body().toString());
        long id = word.body().path("data").path("id").asLong();
        HttpResult removed = delete("/api/vocabulary/words/" + id, auth());
        assertEquals(200, removed.status(), removed.body().toString());
        assertEquals("deleted", removed.body().path("data").path("result").asText());
    }

    private Map<String, String> auth() {
        return Map.of("Authorization", "Bearer " + jwt);
    }

    private HttpResult post(String path, String body, Map<String, String> headers) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        headers.forEach(builder::header);
        HttpResponse<String> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        return new HttpResult(response.statusCode(), json.readTree(response.body()));
    }

    private HttpResult get(String path, Map<String, String> headers) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).GET();
        headers.forEach(builder::header);
        HttpResponse<String> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        return new HttpResult(response.statusCode(), json.readTree(response.body()));
    }

    private HttpResult delete(String path, Map<String, String> headers) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).DELETE();
        headers.forEach(builder::header);
        HttpResponse<String> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        return new HttpResult(response.statusCode(), json.readTree(response.body()));
    }

    private record HttpResult(int status, JsonNode body) {
    }
}
