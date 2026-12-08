"""把听写状态机接到一次真实连接上，播报不经过大模型。"""

import uuid

from core.device_dictation.client import HttpPracticeClient
from core.device_dictation.machine import DictationMachine
from core.handle.intentHandler import speak_txt
from core.handle.sendAudioHandle import send_stt_message
from config.logger import setup_logging

TAG = __name__
logger = setup_logging()


def build_machine(config: dict) -> DictationMachine | None:
    settings = (config or {}).get("dictation") or {}
    if not settings.get("enabled"):
        return None
    client = HttpPracticeClient(
        settings.get("backend_url") or "http://127.0.0.1:8081",
        settings.get("device_token") or "",
        int(settings.get("unit_id") or 1),
    )
    return DictationMachine(client)


async def handle_dictation_turn(conn, text: str) -> bool:
    settings = (conn.config or {}).get("dictation") or {}
    if not settings.get("enabled"):
        return False
    machine = getattr(conn, "dictation_machine", None)
    if machine is None:
        machine = build_machine(conn.config)
        conn.dictation_machine = machine
    if machine is None:
        return False
    turn = machine.handle(text)
    if not turn.handled:
        return False
    conn.sentence_id = uuid.uuid4().hex
    await send_stt_message(conn, text)
    if getattr(conn, "tts", None) is None:
        logger.bind(tag=TAG).error("听写要播报，但语音合成还没准备好")
        return True
    speak_txt(conn, turn.speak)
    logger.bind(tag=TAG).info("听写播报: {}", turn.speak)
    return True
