"""同时连上已启动的后端和语音服务，用文字代替语音走一遍听写。

后端需要 ASSISTIVE_DEVICE_TOKEN，语音服务的 data/.config.yaml 里 dictation.device_token
填同一个值，并且 enable_text_inject 为 true。不需要 DeepSeek 密钥。
"""

import json
import os
import sys
import urllib.error
import urllib.request

BACKEND = os.environ.get("E2E_BACKEND", "http://127.0.0.1:8081")
VOICE = os.environ.get("E2E_VOICE", "http://127.0.0.1:8003")
TOKEN = os.environ.get("ASSISTIVE_DEVICE_TOKEN", "test-device-token")
USERNAME = os.environ.get("ASSISTIVE_DEVICE_USERNAME", "device-demo")
PASSWORD = os.environ.get("ASSISTIVE_DEVICE_USER_PASSWORD", "test-device-pass")


def post(url, body, headers=None):
    data = json.dumps(body).encode("utf-8")
    request = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {"raw": raw}
        return exc.code, payload


def get(url, headers):
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.status, json.loads(response.read().decode("utf-8"))


def main():
    status, login_before = post(BACKEND + "/auth/login", {"username": USERNAME, "password": PASSWORD})
    token = (login_before.get("data") or {}).get("token")
    if status != 200 or not token:
        print("演示账号登录失败", status, login_before)
        return 1
    _, history_before = get(
        BACKEND + "/api/practice/sessions?status=COMPLETED&page=1&pageSize=12",
        {"Authorization": "Bearer " + token},
    )
    before = (history_before.get("data") or {}).get("total", 0)

    status, started = post(VOICE + "/xiaozhi/dictation/utterance", {"text": "开始听写"})
    if status != 200 or "意思是" not in started.get("speak", ""):
        print("取题播报失败", status, started)
        return 1
    print("播报:", started["speak"])

    status, graded = post(VOICE + "/xiaozhi/dictation/utterance", {"text": "mak"})
    if status != 200 or "不太对" not in graded.get("speak", ""):
        print("判分播报失败", status, graded)
        return 1
    print("播报:", graded["speak"])

    status, history = get(
        BACKEND + "/api/practice/sessions?status=COMPLETED&page=1&pageSize=12",
        {"Authorization": "Bearer " + token},
    )
    total = (history.get("data") or {}).get("total", 0)
    if status != 200 or total != before + 1:
        print("历史接口没有新增记录", status, "before", before, "after", total, history)
        return 1
    print("历史记录条数:", before, "->", total)
    print("端到端初测通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
