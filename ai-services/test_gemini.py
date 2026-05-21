import os
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()
key = os.getenv("GEMINI_API_KEY")
print("Key found:", bool(key))

try:
    genai.configure(api_key=key)
    genai_model = genai.GenerativeModel('gemini-pro')
    print("Gemini initialized successfully")
except Exception as e:
    print("Error initializing Gemini:", str(e))
