package com.assistive.backend.controller;

import com.assistive.backend.common.Result;
import com.assistive.backend.practice.ContentService;
import com.assistive.backend.practice.ContentService.CatalogWord;
import com.assistive.backend.practice.ContentService.KnowledgeView;
import com.assistive.backend.practice.ContentService.KnowledgeWrite;
import com.assistive.backend.practice.ContentService.WordWrite;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ContentController {
    private final ContentService content;

    public ContentController(ContentService content) {
        this.content = content;
    }

    @GetMapping("/vocabulary/catalog")
    public Result<List<CatalogWord>> words() {
        return Result.success(content.words());
    }

    @PostMapping("/vocabulary/words")
    public Result<CatalogWord> createWord(@RequestBody WordWrite request) {
        return Result.success(content.createWord(request));
    }

    @PutMapping("/vocabulary/words/{id}")
    public Result<CatalogWord> updateWord(@PathVariable long id, @RequestBody WordWrite request) {
        return Result.success(content.updateWord(id, request));
    }

    @DeleteMapping("/vocabulary/words/{id}")
    public Result<Map<String, String>> deleteWord(@PathVariable long id) {
        return Result.success(Map.of("result", content.removeWord(id)));
    }

    @GetMapping("/knowledge")
    public Result<List<KnowledgeView>> knowledge() {
        return Result.success(content.knowledge());
    }

    @PostMapping("/knowledge/{code}")
    public Result<KnowledgeView> createKnowledge(@PathVariable String code, @RequestBody KnowledgeWrite request) {
        return Result.success(content.saveKnowledge(code, request, true));
    }

    @PutMapping("/knowledge/{code}")
    public Result<KnowledgeView> updateKnowledge(@PathVariable String code, @RequestBody KnowledgeWrite request) {
        return Result.success(content.saveKnowledge(code, request, false));
    }

    @DeleteMapping("/knowledge/{code}")
    public Result<Void> deleteKnowledge(@PathVariable String code) {
        content.deleteKnowledge(code);
        return Result.success();
    }
}
