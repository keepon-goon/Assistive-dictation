"""下载本项目要在本地跑的模型。

用法：在 server/ 目录下执行
    python models/download_models.py

会准备两样东西：
- models/SenseVoiceSmall          语音识别，约 900MB，走 modelscope
- models/snakers4_silero-vad/...  语音活动检测。服务启动时不会自动下载，必须先跑这个脚本，
  或者本机已经 pip 安装了 silero-vad，脚本会从安装包里把 onnx 复制到代码要读的路径。
"""
import os
import shutil
import urllib.request

from modelscope import snapshot_download

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASR_DIR = os.path.join(BASE, "models", "SenseVoiceSmall")
SILERO_ONNX = os.path.join(
    BASE,
    "models",
    "snakers4_silero-vad",
    "src",
    "silero_vad",
    "data",
    "silero_vad.onnx",
)
SILERO_URLS = (
    "https://github.com/snakers4/silero-vad/raw/master/src/silero_vad/data/silero_vad.onnx",
    "https://raw.githubusercontent.com/snakers4/silero-vad/master/src/silero_vad/data/silero_vad.onnx",
)


def download_sensevoice(base_dir=ASR_DIR):
    os.makedirs(os.path.dirname(base_dir), exist_ok=True)
    marker = os.path.join(base_dir, "model.pt")
    if os.path.isfile(marker):
        print("SenseVoiceSmall 已存在，跳过:", base_dir)
        return
    print("开始下载 SenseVoiceSmall ->", base_dir)
    snapshot_download("iic/SenseVoiceSmall", local_dir=base_dir)
    print("SenseVoiceSmall 下载完成")


def ensure_silero(dest=SILERO_ONNX):
    if os.path.isfile(dest) and os.path.getsize(dest) > 1000:
        print("SileroVAD 模型已存在，跳过:", dest)
        return dest
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    packaged = _silero_from_package()
    if packaged:
        shutil.copyfile(packaged, dest)
        print("已从 silero-vad 安装包复制模型:", dest)
        return dest
    last_error = None
    for url in SILERO_URLS:
        try:
            print("下载 SileroVAD ->", dest)
            urllib.request.urlretrieve(url, dest)
            if os.path.getsize(dest) > 1000:
                print("SileroVAD 下载完成")
                return dest
        except Exception as exc:
            last_error = exc
            print("下载失败:", url, exc)
    raise RuntimeError(f"无法准备 SileroVAD 模型: {last_error}")


def _silero_from_package():
    try:
        import silero_vad
    except ImportError:
        return None
    candidate = os.path.join(os.path.dirname(silero_vad.__file__), "data", "silero_vad.onnx")
    if os.path.isfile(candidate):
        return candidate
    return None


def main():
    download_sensevoice()
    ensure_silero()


if __name__ == "__main__":
    main()
