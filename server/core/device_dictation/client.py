"""调用网页后端的设备听写接口。判分仍在后端。"""

import httpx

from core.device_dictation.machine import PracticeError


class HttpPracticeClient:
    def __init__(self, base_url: str, token: str, unit_id: int = 1, timeout: float = 8.0):
        self.base_url = (base_url or "").rstrip("/")
        self.token = token or ""
        self.unit_id = unit_id
        self.timeout = timeout

    def start_session(self) -> dict:
        return self._post("/api/device/sessions", {"unitId": self.unit_id})

    def submit(self, session_id, item_id, answer: str, asr_text: str) -> dict:
        path = f"/api/device/sessions/{session_id}/items/{item_id}/answer"
        return self._post(path, {"answer": answer, "asrText": asr_text})

    def _post(self, path: str, body: dict) -> dict:
        if not self.base_url or not self.token or "你" in self.token or self.token.startswith("<"):
            raise PracticeError("设备令牌还没配置")
        try:
            response = httpx.post(
                self.base_url + path,
                json=body,
                headers={"X-Device-Token": self.token},
                timeout=self.timeout,
            )
        except httpx.HTTPError as exc:
            raise PracticeError("连不上练习本") from exc
        try:
            payload = response.json()
        except ValueError as exc:
            raise PracticeError("练习本返回了看不懂的内容") from exc
        if response.status_code == 401 or payload.get("code") == 401:
            raise PracticeError(payload.get("message") or "设备令牌无效", 401)
        if payload.get("code") != 200:
            raise PracticeError(payload.get("message") or "练习本没有收下这次作答", response.status_code)
        data = payload.get("data")
        if not isinstance(data, dict):
            raise PracticeError("练习本没有返回题目")
        return data
