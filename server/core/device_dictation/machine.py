"""单题听写状态机。

空闲时只有「开始听写」会接手，其它话留给原来的聊天。
进入听写后，下一句当作拼写提交给后端，由后端判分。
"""

from dataclasses import dataclass

from core.device_dictation.spelling import extract_spelling, meaning_from_prompt


class PracticeError(Exception):
    def __init__(self, message, status=None):
        super().__init__(message)
        self.status = status


@dataclass
class Turn:
    handled: bool
    speak: str = ""
    phase: str = "idle"


class DictationMachine:
    def __init__(self, client):
        self.client = client
        self.phase = "idle"
        self.session_id = None
        self.item_id = None
        self.meaning = ""

    def handle(self, text: str) -> Turn:
        raw = (text or "").strip()
        if not raw:
            return Turn(False, "", self.phase)
        if _is_stop(raw) and self.phase == "await":
            self._clear()
            return Turn(True, "好，听写先停一下。", "idle")
        if _is_start(raw):
            if self.phase == "await" and self.meaning:
                return Turn(True, f"还是这一题。意思是{self.meaning}。请一个字母一个字母说。", "await")
            return self._begin()
        if self.phase != "await":
            return Turn(False, "", "idle")
        spelling = extract_spelling(raw)
        if not spelling:
            return Turn(True, "我没听清字母。请一个一个字母再说一遍。", "await")
        try:
            result = self.client.submit(self.session_id, self.item_id, spelling, raw)
        except PracticeError:
            return Turn(True, "练习本暂时连不上。这句话先不算，请再说一遍。", "await")
        self._clear()
        return Turn(True, _feedback(result), "idle")

    def _begin(self) -> Turn:
        try:
            data = self.client.start_session()
        except PracticeError:
            return Turn(True, "练习本暂时连不上，等一下再说开始听写。", self.phase)
        item = (data or {}).get("currentItem") or {}
        session_id = (data or {}).get("sessionId")
        item_id = item.get("itemId")
        if not session_id or not item_id:
            return Turn(True, "练习本暂时连不上，等一下再说开始听写。", self.phase)
        self.session_id = str(session_id)
        self.item_id = str(item_id)
        self.meaning = meaning_from_prompt(item.get("prompt") or "")
        self.phase = "await"
        return Turn(True, f"听写开始。意思是{self.meaning}。请一个字母一个字母说。", "await")

    def _clear(self):
        self.phase = "idle"
        self.session_id = None
        self.item_id = None
        self.meaning = ""


def _compact(text: str) -> str:
    return "".join(ch for ch in text if ch not in " \t\r\n，。！？、,.!?")


def _is_start(text: str) -> bool:
    compact = _compact(text)
    return "开始听写" in compact or compact in {"听写开始", "开始拼写"}


def _is_stop(text: str) -> bool:
    compact = _compact(text)
    return any(phrase in compact for phrase in ("停止听写", "结束听写", "不听了", "不听写"))


def _feedback(result: dict) -> str:
    item = (result or {}).get("item") or {}
    expected = item.get("expectedSpelling") or ""
    if item.get("correct"):
        return f"拼对了，是 {expected}。" if expected else "拼对了。"
    suggestion = item.get("suggestion") or ""
    if "漏写" in suggestion:
        return f"不太对。检查一下词尾有没有漏写 e。正确是 {expected}。"
    if expected:
        return f"不太对。正确是 {expected}。"
    return "不太对。再试一次吧。"
