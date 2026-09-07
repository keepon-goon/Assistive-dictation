"""下载 ASR 模型 SenseVoiceSmall（约 900MB，国内 modelscope 源，速度快）
用法：在本目录（server/）下执行
    python models\\download_models.py
"""
import os

from modelscope import snapshot_download

# server/models/SenseVoiceSmall
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE, "models", "SenseVoiceSmall")

os.makedirs(os.path.dirname(MODEL_DIR), exist_ok=True)

if os.path.exists(os.path.join(MODEL_DIR, "model.pt")):
    print("模型已存在，跳过下载:", MODEL_DIR)
else:
    print("开始下载 SenseVoiceSmall ->", MODEL_DIR)
    snapshot_download("iic/SenseVoiceSmall", local_dir=MODEL_DIR)
    print("模型下载完成！")

# 提示：SileroVAD 的模型在服务器首次启动时自动下载，无需手动处理
