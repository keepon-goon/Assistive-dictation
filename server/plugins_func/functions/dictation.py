"""英语听写工具：让大模型以工具调用方式驱动听写流程。

判定、重听、进度全部由服务端 DictationSession 负责，大模型只负责：
- 孩子说"开始听写" → 调 start
- 听到孩子作答后 → 调 check 并传入孩子说的单词
- 孩子说"再念一遍/没听清" → 调 repeat
- 孩子说"结束/不听了" → 调 stop

注册为 ToolType.SYSTEM_CTL（code 4），保证执行器会把 conn 传入本函数。
"""
from config.logger import setup_logging
from plugins_func.register import register_function, ToolType, ActionResponse, Action
from core.dictation import DictationSession, get_word_list_provider

TAG = __name__
logger = setup_logging()

dictation_function_desc = {
    "type": "function",
    "function": {
        "name": "dictation",
        "description": "英语听写功能。当孩子要求'开始听写''听写单词'时调用 start 开始一轮听写；"
                       "孩子说完一个单词后调用 check 并传入孩子说的内容来判断对错；"
                       "孩子说'再念一遍/没听清'时调用 repeat；孩子说'不听了/结束'时调用 stop。",
        "parameters": {
            "type": "object",
            "properties": {
                "action": {
                    "type": "string",
                    "enum": ["start", "check", "repeat", "stop"],
                    "description": "要执行的动作：start 开始一轮听写；check 判断孩子刚才说的答案；"
                                   "repeat 重听当前单词；stop 结束听写",
                },
                "answer": {
                    "type": "string",
                    "description": "check 动作时必填：孩子说出的英文单词，例如 apple",
                },
            },
            "required": ["action"],
        },
    },
}


def _get_cfg(conn):
    return (conn.config or {}).get("dictation", {})


def _get_session(conn, create=False):
    session = getattr(conn, "_dictation_session", None)
    if session is None and create:
        cfg = _get_cfg(conn)
        words = get_word_list_provider(cfg).load()
        session = DictationSession(
            words, cfg, device_id=getattr(conn, "client_id", "")
        )
        conn._dictation_session = session
        logger.bind(tag=TAG).info(
            f"听写会话创建: {session.session_id}, 单词数 {len(words)}"
        )
    return session


@register_function("dictation", dictation_function_desc, ToolType.SYSTEM_CTL)
def dictation(conn, action, answer=None):
    """听写工具入口，返回给 TTS 直接播报的文本"""
    try:
        action = (action or "").strip()
        if action == "start":
            session = _get_session(conn, create=True)
            session.index = 0  # 重新开始一轮
            session.correct_count = 0
            session.wrong_count = 0
            return ActionResponse(
                action=Action.RESPONSE,
                result="听写开始",
                response="好，开始听写！" + session.play_current(),
            )
        if action == "repeat":
            session = _get_session(conn)
            if session is None:
                return ActionResponse(
                    action=Action.RESPONSE, result="未开始",
                    response="听写还没开始哦，先说：开始听写",
                )
            return ActionResponse(
                action=Action.RESPONSE, result="重听", response=session.repeat()
            )
        if action == "check":
            session = _get_session(conn)
            if session is None:
                return ActionResponse(
                    action=Action.RESPONSE, result="未开始",
                    response="听写还没开始哦，先说：开始听写",
                )
            _, text, _ = session.check(answer or "")
            return ActionResponse(
                action=Action.RESPONSE, result="判断完成", response=text
            )
        if action == "stop":
            conn._dictation_session = None
            return ActionResponse(
                action=Action.RESPONSE, result="结束",
                response="好的，听写结束，下次再见！",
            )
        return ActionResponse(
            action=Action.RESPONSE, result="未知动作",
            response="我不太明白，可以再说一次吗",
        )
    except Exception as e:
        logger.bind(tag=TAG).error(f"听写工具出错: {e}")
        return ActionResponse(
            action=Action.RESPONSE, result="出错",
            response="听写功能暂时出了点问题，请稍后再试",
        )
