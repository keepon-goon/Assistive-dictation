"""听写状态机：假识别文本走完取题、播报、提交、播报对错。"""

from core.device_dictation.machine import DictationMachine, PracticeError
from core.device_dictation.spelling import extract_spelling


class FakePractice:
    def __init__(self, correct_spelling="make"):
        self.correct_spelling = correct_spelling
        self.submits = []
        self.starts = 0

    def start_session(self):
        self.starts += 1
        return {
            "sessionId": "101",
            "totalItems": 1,
            "currentItem": {
                "itemId": "301",
                "position": 1,
                "prompt": "制作；使得\nI can ___ a paper boat.",
            },
        }

    def submit(self, session_id, item_id, answer, asr_text):
        self.submits.append((session_id, item_id, answer, asr_text))
        correct = answer == self.correct_spelling
        suggestion = None
        if not correct and self.correct_spelling == answer + "e":
            suggestion = "检查词尾是否漏写 e。词尾的 e 通常不发音，但仍要写出来。"
        return {
            "status": "COMPLETED",
            "item": {
                "correct": correct,
                "expectedSpelling": self.correct_spelling,
                "submittedAnswer": answer,
                "suggestion": suggestion,
            },
        }


def test_extracts_spaced_letters_and_chinese_names():
    assert extract_spelling("M A K E") == "make"
    assert extract_spelling("mak") == "mak"
    assert extract_spelling("Ｍ-Ａ-Ｋ") == "mak"
    assert extract_spelling("艾姆 诶 开 伊") == "make"
    assert extract_spelling("艾姆，诶，开") == "mak"
    assert extract_spelling("ei bi") == "ab"
    assert extract_spelling("苹果") is None


def test_idle_chat_is_left_to_the_normal_dialogue():
    machine = DictationMachine(FakePractice())
    turn = machine.handle("今天天气怎么样")
    assert turn.handled is False
    assert turn.speak == ""


def test_dictation_round_speaks_prompt_then_scores_mak():
    backend = FakePractice()
    machine = DictationMachine(backend)

    started = machine.handle("我们开始听写吧")
    assert started.handled is True
    assert started.phase == "await"
    assert "意思是制作" in started.speak
    assert "一个字母" in started.speak
    assert backend.starts == 1

    graded = machine.handle("mak")
    assert graded.handled is True
    assert graded.phase == "idle"
    assert "不太对" in graded.speak
    assert "make" in graded.speak
    assert "漏写" in graded.speak
    assert backend.submits == [("101", "301", "mak", "mak")]


def test_spaced_letters_and_chinese_names_are_submitted_with_original_text():
    backend = FakePractice()
    machine = DictationMachine(backend)
    machine.handle("开始听写")
    correct = machine.handle("M A K E")
    assert "拼对了" in correct.speak
    assert backend.submits[-1] == ("101", "301", "make", "M A K E")

    machine.handle("开始听写")
    wrong = machine.handle("艾姆 诶 开")
    assert "不太对" in wrong.speak
    assert backend.submits[-1] == ("101", "301", "mak", "艾姆 诶 开")


def test_unclear_answer_does_not_submit_and_backend_errors_are_spoken():
    class Down:
        def start_session(self):
            raise PracticeError("down")

        def submit(self, *args):
            raise AssertionError("不应提交")

    down = DictationMachine(Down())
    failed = down.handle("开始听写")
    assert "连不上" in failed.speak
    assert failed.phase == "idle"

    backend = FakePractice()
    machine = DictationMachine(backend)
    machine.handle("开始听写")
    again = machine.handle("苹果")
    assert "没听清" in again.speak
    assert again.phase == "await"
    assert backend.submits == []
