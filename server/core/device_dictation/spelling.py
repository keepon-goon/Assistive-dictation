"""把听写回答收成一串小写英文字母。

孩子可能逐个字母说。识别结果里会是 "M A K E"，也可能是中文读音
"艾姆 诶 开 伊"。这里只做字母归一，不判断对错。
"""

import re
import unicodedata

# 长的读音放前面，避免「艾克斯」被拆成「艾」。
_LETTER_NAMES = (
    ("艾克斯", "x"),
    ("爱克斯", "x"),
    ("达不溜", "w"),
    ("大不溜", "w"),
    ("艾弗", "f"),
    ("艾夫", "f"),
    ("艾尺", "h"),
    ("艾奇", "h"),
    ("艾勒", "l"),
    ("埃勒", "l"),
    ("艾尔", "l"),
    ("埃尔", "l"),
    ("艾儿", "r"),
    ("艾日", "r"),
    ("艾姆", "m"),
    ("埃姆", "m"),
    ("艾木", "m"),
    ("艾斯", "s"),
    ("艾思", "s"),
    ("诶", "a"),
    ("哎", "a"),
    ("比", "b"),
    ("西", "c"),
    ("瑟", "c"),
    ("迪", "d"),
    ("弟", "d"),
    ("伊", "e"),
    ("衣", "e"),
    ("吉", "g"),
    ("记", "g"),
    ("杰", "j"),
    ("开", "k"),
    ("凯", "k"),
    ("姆", "m"),
    ("恩", "n"),
    ("嗯", "n"),
    ("欧", "o"),
    ("哦", "o"),
    ("批", "p"),
    ("皮", "p"),
    ("丘", "q"),
    ("秋", "q"),
    ("提", "t"),
    ("梯", "t"),
    ("优", "u"),
    ("由", "u"),
    ("维", "v"),
    ("外", "y"),
    ("歪", "y"),
    ("贼", "z"),
    ("兹", "z"),
    ("艾", "i"),
)

_PINYIN = {
    "ei": "a",
    "bi": "b",
    "xi": "c",
    "si": "c",
    "di": "d",
    "yi": "e",
    "aifu": "f",
    "ji": "g",
    "ai": "i",
    "jie": "j",
    "kai": "k",
    "kei": "k",
    "aimu": "m",
    "en": "n",
    "ou": "o",
    "pi": "p",
    "qiu": "q",
    "aier": "r",
    "aisi": "s",
    "ti": "t",
    "you": "u",
    "wei": "v",
    "dabuliou": "w",
    "aikesi": "x",
    "wai": "y",
    "zei": "z",
    "aichi": "h",
    "aile": "l",
}


def extract_spelling(text: str) -> str | None:
    """抽出用于判分的小写字母。整句对不上字母时返回 None。"""
    if text is None:
        return None
    normalized = unicodedata.normalize("NFKC", text).strip()
    if not normalized:
        return None
    cjk = "".join(ch for ch in normalized if _is_cjk(ch))
    if cjk:
        return _consume_names(cjk)
    tokens = re.findall(r"[A-Za-z]+", normalized)
    if not tokens:
        return None
    if all(len(token) == 1 for token in tokens):
        return "".join(tokens).lower()
    if len(tokens) >= 2 and all(token.lower() in _PINYIN for token in tokens):
        return "".join(_PINYIN[token.lower()] for token in tokens)
    if len(tokens) == 1:
        return tokens[0].lower()
    return None


def _is_cjk(ch: str) -> bool:
    code = ord(ch)
    return 0x4E00 <= code <= 0x9FFF


def _consume_names(compact: str) -> str | None:
    if not compact:
        return None
    letters = []
    index = 0
    while index < len(compact):
        matched = False
        for name, letter in _LETTER_NAMES:
            if compact.startswith(name, index):
                letters.append(letter)
                index += len(name)
                matched = True
                break
        if not matched:
            return None
    return "".join(letters) if letters else None


def meaning_from_prompt(prompt: str) -> str:
    first = (prompt or "").split("\n", 1)[0].strip()
    first = re.split(r"[；;]", first, maxsplit=1)[0].strip()
    return first or "这个词"
