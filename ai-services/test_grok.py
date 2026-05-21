import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

# Key provided by user (loaded from env)
API_KEY = os.getenv("XAI_API_KEY")

BASE_URL = "https://api.x.ai/v1"

client = OpenAI(api_key=API_KEY, base_url=BASE_URL) if API_KEY else None


models_to_try = [
    "grok-4",
    "grok-4.20-non-reasoning",
    "grok-4.1-fast-non-reasoning",
    "grok-3",
    "grok-3-mini",
    "grok-2-1212",
    "grok-2-latest",
    "grok-beta"
]

if not API_KEY:
    print("Error: XAI_API_KEY environment variable is not set. Please check your .env file.")
    exit(1)

print(f"Testing key: {API_KEY[:10]}...")

for model in models_to_try:
    try:
        print(f"Trying model: {model}...", end=" ", flush=True)
        response = client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": "hi"}],
            max_tokens=5
        )
        print(" SUCCESS!")
        print(f"Response: {response.choices[0].message.content}")
        break
    except Exception as e:
        print(f" FAIL: {e}")

try:
    print("\nTrying to list models:", end=" ", flush=True)
    mlist = client.models.list()
    print(" SUCCESS!")
    for m in mlist.data:
        print(f"- {m.id}")
except Exception as e:
    print(f" FAIL: {e}")
