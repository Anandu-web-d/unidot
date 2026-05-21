# Grok AI API Setup Guide (xAI)

## 1. Add API Key
Open `ai-services/.env` or the main root `.env` and add your xAI Grok API key:
```env
XAI_API_KEY=your_xai_grok_key_here
XAI_MODEL=grok-beta  # Or grok-4 if applicable
```

## 2. Install Dependencies
Open a terminal in the `ai-services` directory and run:
```bash
pip install -r requirements.txt
```
This will install `diskcache`, `openai`, `tenacity`, and `faiss-cpu`.
 
 ## 3. Persistent FAISS Index
The AI service automatically indexes all MongoDB documents on startup. The index is saved to `faiss_index.bin` and `faiss_map.json`. 

## 4. Response Caching
To reduce latency and API costs, AI responses are cached in the `ai_cache/` directory using `diskcache`.

## 5. Restart Services
1. Run the startup script (Windows: `start-dev.bat`, Linux/Mac: `start-dev.sh`).
2. Alternatively, start the AI service manually:
   ```bash
   cd ai-services
   python app.py
   ```

## 6. Test
Go to the "Smart Research" page in the web app and try the **Semantic Search** and **AI Brain Chat**!
