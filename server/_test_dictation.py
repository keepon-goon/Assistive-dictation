# -*- coding: utf-8 -*-
"""听写逻辑冒烟测试：模拟一轮完整听写，验证状态机与 JSONL 日志"""
import os
import sys
import json

os.chdir(os.path.dirname(os.path.abspath(__file__)))

from core.dictation import (
    DictationSession,
    get_word_list_provider,
    ApiWordListProvider,
    DictationError,
)

cfg = {
    "word_list_path": "data/wordlist.json",
    "log_dir": "data/dictation_logs",
    "max_attempts": 2,
    "word_list_source": "local",
}

words = get_word_list_provider(cfg).load()
assert len(words) == 12, f"单词数应为12，实际{len(words)}"
s = DictationSession(words, cfg, device_id="unit-test")

print("== 流程 ==")
print("P:", s.play_current())           # 第 1 个：苹果
ok, t, _ = s.check("apple")             # 对
print("check(apple):", ok, "|", t)
ok, t, _ = s.check("dog")               # 错(第1次) → 再听一遍
print("check(dog):", ok, "|", t)
ok, t, _ = s.check("cat")               # 又错(第2次) → 公布答案进下一个
print("check(cat):", ok, "|", t)
print("R:", s.repeat())                 # 重听当前
# 直接快进到结束
while s.current() is not None:
    ok, t, _ = s.check(s.current()["word"])
print("最后:", t)

# 日志校验
log_dir = cfg["log_dir"]
day = __import__("datetime").datetime.now().strftime("%Y-%m-%d")
log_path = os.path.join(log_dir, f"{day}.jsonl")
assert os.path.exists(log_path), "日志文件不存在"
with open(log_path, "r", encoding="utf-8") as f:
    lines = [json.loads(l) for l in f if l.strip()]
events = [l["event"] for l in lines]
print("== 日志事件序列 ==")
print(events)
assert "word_played" in events and "answer" in events and "summary" in events
print("== 日志样例 ==")
print(json.dumps(lines[0], ensure_ascii=False))

# ApiProvider 预留报错
try:
    ApiWordListProvider("http://x").load()
    raise SystemExit("ApiWordListProvider 应报错")
except DictationError as e:
    print("Api 预留提示正常:", str(e)[:30])

print("\n✅ 听写逻辑冒烟测试全部通过")
