import os
import requests
from dotenv import load_dotenv

# 加载 .env
load_dotenv()

api_key = os.getenv("DEEPSEEK_API_KEY")
print(f"测试 API Key: {api_key[:20]}...")

url = "https://api.deepseek.com/v1/chat/completions"
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

payload = {
    "model": "deepseek-chat",
    "messages": [
        {"role": "user", "content": "你好，请简单介绍一下你自己"}
    ],
    "max_tokens": 100,
    "temperature": 0.7
}

print("正在调用 DeepSeek API...")
try:
    response = requests.post(url, headers=headers, json=payload, timeout=30)
    print(f"HTTP 状态码: {response.status_code}")
    
    if response.status_code == 200:
        result = response.json()
        content = result["choices"][0]["message"]["content"]
        print("✅ API 调用成功！")
        print(f"响应内容: {content}")
    else:
        print(f"❌ API 调用失败: {response.status_code}")
        print(f"错误详情: {response.text}")
        
except requests.exceptions.Timeout:
    print("❌ 请求超时")
except Exception as e:
    print(f"❌ 错误: {e}")