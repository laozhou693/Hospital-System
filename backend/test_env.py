import os
from dotenv import load_dotenv
import sys

# 尝试加载 .env 文件
env_path = os.path.join(os.path.dirname(__file__), '.env')
print(f"查找 .env 文件: {env_path}")
print(f"文件是否存在: {os.path.exists(env_path)}")

if os.path.exists(env_path):
    load_dotenv(env_path)
    print("✅ 已加载 .env 文件")
else:
    # 尝试其他路径
    alt_path = os.path.join(os.path.dirname(__file__), '..', '.env')
    print(f"尝试备用路径: {alt_path}")
    if os.path.exists(alt_path):
        load_dotenv(alt_path)
        print("✅ 已加载备用 .env 文件")

# 检查环境变量
api_key = os.getenv("DEEPSEEK_API_KEY")
print(f"\nDEEPSEEK_API_KEY: {api_key[:20] if api_key else '未找到'}...")

if not api_key:
    print("\n❌ 问题：未找到 DEEPSEEK_API_KEY")
    print("请确保 .env 文件内容格式正确：")
    print("DEEPSEEK_API_KEY=sk-你的实际key")
    print("\n注意：不要有引号，不要有空格")