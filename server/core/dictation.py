"""听写模式核心逻辑（与服务器框架解耦，便于复用和单测）

设计要点：
- 单词来源通过 WordListProvider 抽象。当前提供 LocalWordListProvider（读本地 JSON）；
  后续要对接团队后端时，实现 ApiWordListProvider 并在配置里把 word_list_source 改成
  "api" 即可，业务代码不需要改动。
- 会话状态挂在连接对象上，一个设备一个会话，互不干扰。
- 过程信号（报词时间、作答内容、对错、尝试次数、近似度、作答时延）实时写入 JSONL
  日志，供后续"感-诊-迁-策"功能使用。
"""
import difflib
import json
import os
import time
import uuid
from datetime import datetime

from config.config_loader import get_project_dir
from config.logger import setup_logging

TAG = __name__
logger = setup_logging()


class DictationError(Exception):
    pass


class WordListProvider:
    """单词表提供者接口：实现只需返回 [{"word": "apple", "zh": "苹果"}, ...]"""

    def load(self):
        raise NotImplementedError


class LocalWordListProvider(WordListProvider):
    """从本地 JSON 文件读取单词表（支持 [{"word","zh"}] 或 {"words":[...]} 两种格式）"""

    def __init__(self, path):
        self.path = path

    def load(self):
        path = self.path
        if not os.path.isabs(path):
            path = os.path.join(get_project_dir(), path)
        if not os.path.exists(path):
            raise DictationError(f"单词表文件不存在: {path}")
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        words = data.get("words", data) if isinstance(data, dict) else data
        if not isinstance(words, list) or not words:
            raise DictationError(f"单词表为空: {path}")
        result = []
        for w in words:
            if isinstance(w, dict):
                result.append({"word": str(w.get("word", "")).strip(),
                               "zh": str(w.get("zh", w.get("word", ""))).strip()})
            else:
                result.append({"word": str(w).strip(), "zh": str(w).strip()})
        if not any(item["word"] for item in result):
            raise DictationError(f"单词表没有有效单词: {path}")
        return result


class ApiWordListProvider(WordListProvider):
    """预留：从团队后端接口拉取单词表（方案二，落地时实现）。

    接口约定：GET {url} 返回 {"words": [{"word": "...", "zh": "..."}, ...]}
    """

    def __init__(self, url):
        self.url = url

    def load(self):
        raise DictationError(
            "单词表来源配置为 api，但 ApiWordListProvider 尚未实现。"
            "请先把 dictation.word_list_source 改回 local，或联系开发同学落地后端接口。"
        )


def get_word_list_provider(cfg):
    """按配置创建单词表提供者"""
    source = (cfg or {}).get("word_list_source", "local")
    if source == "api":
        return ApiWordListProvider((cfg or {}).get("api_url", ""))
    return LocalWordListProvider((cfg or {}).get("word_list_path", "data/wordlist.json"))


class DictationSession:
    """单个听写会话：管理进度、尝试次数、统计，并写过程日志"""

    def __init__(self, words, cfg, device_id=""):
        self.session_id = uuid.uuid4().hex[:8]
        self.words = words
        self.max_attempts = max(1, int((cfg or {}).get("max_attempts", 2)))
        self.log_dir = (cfg or {}).get("log_dir", "data/dictation_logs")
        if not os.path.isabs(self.log_dir):
            self.log_dir = os.path.join(get_project_dir(), self.log_dir)
        self.device_id = device_id or ""
        self.index = 0          # 当前单词下标（0-based）
        self.attempt = 0        # 当前单词已尝试次数
        self.correct_count = 0
        self.wrong_count = 0
        self.last_played_ts = None  # 上次报词时间，用于计算作答时延
        self._ensure_log_dir()

    # ---------- 日志 ----------
    def _ensure_log_dir(self):
        os.makedirs(self.log_dir, exist_ok=True)

    def _log(self, event, **extra):
        record = {
            "ts": datetime.now().isoformat(timespec="milliseconds"),
            "session": self.session_id,
            "device": self.device_id,
            "event": event,
            "word_index": self.index,
        }
        record.update(extra)
        day = datetime.now().strftime("%Y-%m-%d")
        path = os.path.join(self.log_dir, f"{day}.jsonl")
        try:
            with open(path, "a", encoding="utf-8") as f:
                f.write(json.dumps(record, ensure_ascii=False) + "\n")
        except Exception as e:
            logger.bind(tag=TAG).warning(f"写听写过程日志失败: {e}")

    # ---------- 流程 ----------
    def current(self):
        return self.words[self.index] if 0 <= self.index < len(self.words) else None

    def play_current(self):
        """播报当前单词（报中文意思，孩子说英文），返回给 TTS 的文本"""
        w = self.current()
        if w is None:
            return "听写已经全部完成啦"
        self.attempt = 0
        self.last_played_ts = time.time()
        self._log("word_played", word=w["word"], zh=w["zh"])
        return f"第 {self.index + 1} 个单词：{w['zh']}"

    def check(self, answer):
        """判断孩子答案。返回 (correct, response_text, near_miss)"""
        w = self.current()
        if w is None:
            return False, "听写还没有开始，请先说：开始听写", 0.0

        self.attempt += 1
        latency = None
        if self.last_played_ts:
            latency = round(time.time() - self.last_played_ts, 2)

        std = self._normalize(answer)
        target = self._normalize(w["word"])
        near = round(difflib.SequenceMatcher(None, std, target).ratio(), 2) if std else 0.0
        correct = bool(std and std == target)

        if correct:
            self.correct_count += 1
            self._log("answer", word=w["word"], zh=w["zh"], answer=answer,
                      correct=True, attempt=self.attempt, near_miss=near, latency=latency)
            self._advance()
            if self.index >= len(self.words):
                return True, self.finish(), near
            return True, f"答对啦！{self.play_current()}", near

        self.wrong_count += 1
        self._log("answer", word=w["word"], zh=w["zh"], answer=answer,
                  correct=False, attempt=self.attempt, near_miss=near, latency=latency)
        if self.attempt < self.max_attempts:
            # 答错再报一遍
            return False, f"不对哦，再听一遍：{w['zh']}", near
        # 两次都错：公布答案，进下一个
        self._log("reveal", word=w["word"], zh=w["zh"], answer=answer,
                  attempt=self.attempt, near_miss=near)
        self._advance()
        if self.index >= len(self.words):
            return False, f"正确答案是 {w['word']}。{self.finish()}", near
        return False, f"正确答案是 {w['word']}。{self.play_current()}", near

    def repeat(self):
        """孩子要求重听当前单词"""
        w = self.current()
        if w is None:
            return "听写已经全部完成啦"
        self.last_played_ts = time.time()
        self._log("repeat", word=w["word"], zh=w["zh"])
        return f"再听一遍：{w['zh']}"

    def _advance(self):
        self.index += 1

    def finish(self):
        total = len(self.words)
        self._log("summary", total=total,
                  correct=self.correct_count, wrong=self.wrong_count)
        return (f"听写结束！一共 {total} 个单词，答对 {self.correct_count} 个。"
                f"要再来一轮吗？")

    @staticmethod
    def _normalize(text):
        """规范化答案：去标点空格、转小写，只留字母数字"""
        return "".join(ch for ch in (text or "").strip().lower() if ch.isalnum())
