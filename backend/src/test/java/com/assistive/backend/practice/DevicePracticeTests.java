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
class DevicePracticeTests {
    private static final String TOKEN = "test-device-token";

    @LocalServerPort
    int port;

    private final ObjectMapper json = new ObjectMapper();

    @Autowired
    JdbcClient jdbc;

    private final HttpClient http = HttpClient.newHttpClient();

    @BeforeEach
    void clearDemoSessions() {
        Long userId = jdbc.sql("SELECT id FROM sys_user WHERE username = 'device-demo'")
                .query(Long.class).optional().orElse(null);
        if (userId == null) {
            return;
        }
        jdbc.sql("""
                DELETE i FROM practice_item i
                INNER JOIN practice_session s ON s.id = i.session_id
                WHERE s.user_id = :userId
                """).param("userId", userId).update();
        jdbc.sql("DELETE FROM practice_session WHERE user_id = :userId AND source_session_id IS NOT NULL")
                .param("userId", userId).update();
        jdbc.sql("DELETE FROM practice_session WHERE user_id = :userId")
                .param("userId", userId).update();
    }

    @Test
    void rejectsMissingAndWrongDeviceToken() throws Exception {
        HttpResult missing = post("/api/device/sessions", "{}", Map.of());
        assertEquals(401, missing.status());
        assertEquals(401, missing.body().path("code").asInt());

        HttpResult wrong = post("/api/device/sessions", "{}", Map.of("X-Device-Token", "not-the-token"));
        assertEquals(401, wrong.status());
        assertEquals("设备令牌无效", wrong.body().path("message").asText());
    }

    @Test
    void marksMakWrongForMakeAndStoresTheItem() throws Exception {
        JsonNode started = startSession();
        assertEquals(1, started.path("totalItems").asInt());
        assertTrue(started.path("currentItem").path("prompt").asText().contains("制作"));
        String sessionId = started.path("sessionId").asText();
        String itemId = started.path("currentItem").path("itemId").asText();

        JsonNode graded = answer(sessionId, itemId, "mak", "M A K");
        assertFalse(graded.path("item").path("correct").asBoolean());
        assertEquals("make", graded.path("item").path("expectedSpelling").asText());
        assertEquals("mak", graded.path("item").path("submittedAnswer").asText());
        assertEquals("M A K", graded.path("item").path("asrText").asText());
        assertEquals("COMPLETED", graded.path("status").asText());
        assertTrue(graded.path("item").path("suggestion").asText().contains("漏写"));

        String stored = jdbc.sql("SELECT submitted_answer FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(String.class).single();
        String heard = jdbc.sql("SELECT asr_text FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(String.class).single();
        Boolean correct = jdbc.sql("SELECT correct FROM practice_item WHERE id = :id")
                .param("id", Long.parseLong(itemId)).query(Boolean.class).single();
        assertEquals("mak", stored);
        assertEquals("M A K", heard);
        assertEquals(Boolean.FALSE, correct);
    }

    @Test
    void marksMakeCorrectAndHistoryListsTheSession() throws Exception {
        JsonNode started = startSession();
        String sessionId = started.path("sessionId").asText();
        String itemId = started.path("currentItem").path("itemId").asText();
        JsonNode graded = answer(sessionId, itemId, "make", "make");
        assertTrue(graded.path("item").path("correct").asBoolean());
        assertEquals("make", graded.path("item").path("expectedSpelling").asText());
        assertEquals("COMPLETED", graded.path("status").asText());

        HttpResult login = post("/auth/login",
                "{\"username\":\"device-demo\",\"password\":\"test-device-pass\"}", Map.of());
        assertEquals(200, login.status());
        String jwt = login.body().path("data").path("token").asText();
        HttpResult history = get("/api/practice/sessions", Map.of("Authorization", "Bearer " + jwt));
        assertEquals(200, history.status());
        assertEquals(1, history.body().path("data").path("total").asInt());
        assertEquals(sessionId, history.body().path("data").path("sessions").get(0).path("sessionId").asText());
        assertEquals(1, history.body().path("data").path("sessions").get(0).path("correctCount").asInt());
    }

    private JsonNode startSession() throws Exception {
        HttpResult result = post("/api/device/sessions", "{\"unitId\":1}", Map.of("X-Device-Token", TOKEN));
        assertEquals(200, result.status(), result.body().toString());
        assertEquals(200, result.body().path("code").asInt());
        return result.body().path("data");
    }

    private JsonNode answer(String sessionId, String itemId, String spelling, String asrText) throws Exception {
        String body = json.writeValueAsString(Map.of("answer", spelling, "asrText", asrText));
        HttpResult result = post("/api/device/sessions/" + sessionId + "/items/" + itemId + "/answer", body,
                Map.of("X-Device-Token", TOKEN));
        assertEquals(200, result.status(), result.body().toString());
        return result.body().path("data");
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

    private record HttpResult(int status, JsonNode body) {
    }
}
