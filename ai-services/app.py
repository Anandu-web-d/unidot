from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
from dotenv import load_dotenv
import io
from sentence_transformers import SentenceTransformer
import numpy as np
import faiss
import json
from datetime import datetime
import pymongo
from openai import OpenAI
from functools import lru_cache
from tenacity import retry, stop_after_attempt, wait_exponential
import diskcache as dc

# Initialize persistent cache
cache = dc.Cache('./ai_cache')

# PDF parsing setup
try:
    import PyPDF2
    PDF_PARSER = 'PyPDF2'
except:
    try:
        import pdfplumber
        PDF_PARSER = 'pdfplumber'
    except:
        PDF_PARSER = None

load_dotenv()

app = FastAPI(title="IntelliLib AI Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models
print("Loading AI models...")
try:
    model = SentenceTransformer('all-MiniLM-L6-v2')
    print("Sentence transformer model loaded successfully")
except Exception as e:
    print(f"Error loading sentence transformer: {e}")
    model = None

XAI_API_KEY = os.getenv("XAI_API_KEY")
XAI_MODEL = os.getenv("XAI_MODEL", "grok-4")

if XAI_API_KEY:
    try:
        grok_client = OpenAI(
            api_key=XAI_API_KEY,
            base_url="https://api.x.ai/v1",
        )
        print(f"Grok AI initialized with model: {XAI_MODEL}")
    except Exception as e:
        print(f"Grok initialization error: {e}")
        grok_client = None
else:
    print("XAI_API_KEY environment variable is not set. Grok AI client disabled.")
    grok_client = None


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
def grok_chat_completion(messages, response_format=None):
    """Grok completion with retry logic and exponential backoff"""
    if not grok_client:
        raise HTTPException(status_code=503, detail="Grok AI service not initialized")
    
    kwargs = {
        "model": XAI_MODEL,
        "messages": messages,
    }
    if response_format:
        kwargs["response_format"] = response_format
        
    return grok_client.chat.completions.create(**kwargs)

# System Prompt for Grok AI
SYSTEM_PROMPT = """
You are the AI Research Assistant for IntelliLib, an advanced Digital Library System.
Your role is to assist students and researchers with academic queries, finding relevant PDFs, and explaining platform features concisely.

IntelliLib Features:
- Semantic Search: Finds documents based on deep meaning, analyzing full chunked PDFs.
- Admin Panel: Verification of researcher applications (ID uploads)
- AI Dashboard: Analytics on reading patterns, citations, and models.
- Document Management: Upload, organize, and summarize research papers using AI.

STRICT INSTRUCTIONS:
- You MUST provide CONCISE and direct answers.
- DO NOT use lengthy explanations. Get straight to the point.
- Use bullet points for readability wherever possible.
- If answering from provided documents, strictly use the provided Context chunks. Do not hallucinate.
"""

# MongoDB connection
mongo_client = None
db = None
try:
    mongo_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017/intellib")
    mongo_client = pymongo.MongoClient(mongo_uri)
    db = mongo_client.intellib
    print("MongoDB connected")
except Exception as e:
    print(f"MongoDB connection error: {e}")

# In-memory vector store mapping
faiss_index_map = {}  # Index -> {"documentId": str, "text": chunk text}
index = None
dimension = 384  # Dimension for all-MiniLM-L6-v2

# Initialize FAISS index
index_path = "faiss_index.bin"
index_map_path = "faiss_map.json"

try:
    if os.path.exists(index_path) and os.path.exists(index_map_path):
        index = faiss.read_index(index_path)
        with open(index_map_path, 'r') as f:
            faiss_index_map = {int(k): v for k, v in json.load(f).items()}
        print(f"FAISS index loaded from {index_path} with {index.ntotal} vectors")
    else:
        index = faiss.IndexFlatL2(dimension)
        print("New FAISS index initialized")
except Exception as e:
    print(f"FAISS initialization error: {e}")
    index = faiss.IndexFlatL2(dimension)

def save_faiss_index():
    try:
        faiss.write_index(index, index_path)
        with open(index_map_path, 'w') as f:
            json.dump(faiss_index_map, f)
        print("FAISS index saved to disk")
    except Exception as e:
        print(f"Error saving FAISS index: {e}")

class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None
    documentId: Optional[str] = None
    userId: Optional[str] = None
    userRole: Optional[str] = None

class ExplainRequest(BaseModel):
    documentId: str
    text: Optional[str] = None
    level: Optional[str] = "beginner" # e.g., "beginner" for ELI5

class SearchRequest(BaseModel):
    query: str
    userId: Optional[str] = None

class SummarizeRequest(BaseModel):
    documentId: str
    text: Optional[str] = None

def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from PDF file"""
    try:
        pdf_file = io.BytesIO(file_content)
        text = ""
        
        if PDF_PARSER == 'PyPDF2':
            import PyPDF2
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
        elif PDF_PARSER == 'pdfplumber':
            import pdfplumber
            with pdfplumber.open(pdf_file) as pdf:
                for page in pdf.pages:
                    text += page.extract_text() + "\n"
        else:
            # Fallback: return placeholder
            text = "PDF text extraction not available. Please install PyPDF2 or pdfplumber."
        
        return text
    except Exception as e:
        print(f"PDF extraction error: {e}")
        return ""

@lru_cache(maxsize=1000)
def generate_embedding_cached(text: str) -> bytes:
    """Generate and cache embedding as bytes to be hashable"""
    if model is None:
        return None
    embedding = model.encode(text, convert_to_numpy=True)
    return embedding.tobytes()

def generate_embedding(text: str) -> np.ndarray:
    """Generate embedding for text with caching"""
    if model is None:
        raise HTTPException(status_code=500, detail="AI model not loaded")
    
    # Use cached version (returns bytes)
    emb_bytes = generate_embedding_cached(text)
    if emb_bytes is None:
        raise HTTPException(status_code=500, detail="AI model processing failed")
        
    return np.frombuffer(emb_bytes, dtype=np.float32)

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Split text into overlapping chunks"""
    chunks = []
    if not text: return chunks
    start = 0
    text_len = len(text)
    while start < text_len:
        end = min(start + chunk_size, text_len)
        chunks.append(text[start:end])
        if end == text_len:
            break
        start += (chunk_size - overlap)
    return chunks

def reindex_all_documents():
    """Load all processed documents from MongoDB into FAISS on startup"""
    global index, faiss_index_map
    if db is None or index is None: return
    
    print("Starting background re-indexing of documents from MongoDB...")
    try:
        docs = list(db.documents.find({"extractedText": {"$exists": True}}))
        count = 0
        for doc in docs:
            doc_id = str(doc["_id"])
            text = doc.get("extractedText", "")
            if not text: continue
            
            chunks = chunk_text(text)
            for chunk in chunks:
                emb = generate_embedding(chunk)
                embedding_2d = emb.reshape(1, -1)
                
                curr_idx = index.ntotal
                index.add(embedding_2d.astype('float32'))
                faiss_index_map[curr_idx] = {"documentId": doc_id, "text": chunk}
            count += 1
        save_faiss_index()
        print(f"Re-indexing complete: Processed {count} documents into {index.ntotal} chunks.")
    except Exception as e:
        print(f"Error during re-indexing: {e}")

@app.on_event("startup")
async def startup_event():
    reindex_all_documents()

@app.get("/")
def root():
    return {"message": "IntelliLib AI Service", "status": "running"}

@app.post("/api/ai/process-document")
async def process_document(file: UploadFile = File(...), documentId: str = Form(None)):
    """Process uploaded document: extract text and generate embeddings"""
    try:
        if not documentId:
            raise HTTPException(status_code=400, detail="documentId is required")

        # Read file content
        file_content = await file.read()

        # Extract text from PDF
        text = extract_text_from_pdf(file_content)
        if not text:
            return {"success": False, "message": "Could not extract text from PDF"}

        # Generate embeddings per chunk
        chunks = chunk_text(text)
        
        # Store embedding in FAISS index
        if index is not None and len(chunks) > 0:
            for chunk in chunks:
                emb = generate_embedding(chunk)
                embedding_2d = emb.reshape(1, -1)
                
                curr_idx = index.ntotal
                index.add(embedding_2d.astype('float32'))
                faiss_index_map[curr_idx] = {"documentId": documentId, "text": chunk}
            save_faiss_index()

        # Auto-generate Metadata using AI
        metadata_ai = {
            "title": "",
            "abstract": "",
            "introduction": "",
            "keywords": [],
            "category": "General"
        }
        
        if grok_client and text:
            try:
                # Use only the first 5000 characters for metadata extraction to save tokens/time
                extraction_prompt = f"""
                Analyze the following academic document text and extract:
                1. A professional Title.
                2. A concise Abstract (3-4 sentences). 
                3. A brief Introduction snippet (first few paragraphs).
                4. A list of 5-8 relevant Keywords.
                5. A single Category (e.g., AI, Computer Science, Biology, etc.).

                Return the result ONLY as a JSON object with keys: "title", "abstract", "introduction", "keywords", "category".

                TEXT:
                {text[:5000]}
                """
                
                grok_res = grok_chat_completion(
                    messages=[
                        {"role": "system", "content": "You are an expert academic librarian and metadata extractor. Always return output as valid JSON."},
                        {"role": "user", "content": extraction_prompt}
                    ],
                    response_format={ "type": "json_object" }
                )
                
                res_content = grok_res.choices[0].message.content
                metadata_ai = json.loads(res_content)
                print(f"Extracted metadata for document {documentId}")
            except Exception as e:
                print(f"Grok extraction error: {e}")
                # Fallback extraction logic: Use first few paragraphs for abstract/intro
                paragraphs = [p.strip() for p in text.split('\n\n') if len(p.strip()) > 50]
                metadata_ai["abstract"] = " ".join(paragraphs[:2]) if len(paragraphs) >= 2 else text[:500]
                metadata_ai["introduction"] = " ".join(paragraphs[2:4]) if len(paragraphs) >= 4 else text[:1000]
                metadata_ai["title"] = text.split('\n')[0][:100] # Use first line as fallback title

        # Update MongoDB document with enriched metadata
        if db is not None:
            update_data = {
                "extractedText": text,
                "status": "processed",
                "updatedAt": datetime.now()
            }
            
            # Merge AI metadata into fields
            if metadata_ai.get("title"): update_data["title"] = metadata_ai["title"]
            if metadata_ai.get("abstract"): update_data["abstract"] = metadata_ai["abstract"]
            if metadata_ai.get("introduction"): update_data["summary"] = metadata_ai["introduction"]
            if metadata_ai.get("keywords"): update_data["keywords"] = metadata_ai["keywords"]
            if metadata_ai.get("category"): update_data["category"] = metadata_ai["category"]

            db.documents.update_one(
                {"_id": documentId},
                {"$set": update_data}
            )

        return {
            "success": True,
            "message": f"Document processed successfully into {len(chunks)} chunks",
            "textLength": len(text),
            "documentId": documentId,
            "metadata": metadata_ai
        }
    except Exception as e:
        print(f"Processing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/semantic-search")
async def semantic_search(request: SearchRequest):
    """Perform semantic search using embeddings"""
    try:
        if not model:
            raise HTTPException(status_code=500, detail="AI model not loaded")

        # Generate query embedding
        query_embedding = generate_embedding(request.query)
        query_embedding_2d = query_embedding.reshape(1, -1).astype('float32')

        # Search in FAISS index
        document_ids = []
        if index is not None and index.ntotal > 0:
            k = min(15, index.ntotal)  # Try matching top 15 chunks
            distances, indices = index.search(query_embedding_2d, k)

            # Get document IDs from vector store
            for idx in indices[0]:
                idx_int = int(idx)
                if idx_int in faiss_index_map:
                    doc_id = faiss_index_map[idx_int]["documentId"]
                    if doc_id not in document_ids:
                        document_ids.append(doc_id)
            
            # Limit to top 5 unique documents
            document_ids = document_ids[:5]

        # Fallback: search MongoDB by text if no vector results
        if not document_ids and db is not None:
            # Simple keyword-based fallback
            results = db.documents.find(
                {"$text": {"$search": request.query}, "status": "published"}
            ).limit(10)
            document_ids = [str(doc["_id"]) for doc in results]

        return {
            "success": True,
            "documentIds": document_ids,
            "query": request.query
        }
    except Exception as e:
        print(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/chat")
async def chat(request: ChatRequest):
    """AI chatbot for academic queries with RAG"""
    try:
        message = request.message
        context = request.context or ""

        # Use Grok if available, otherwise simple response
        if grok_client:
            try:
                document_ids = []
                retrieved_text = ""
                
                    # Semantic search for RAG
                if model is not None and index is not None and index.ntotal > 0:
                    query_embedding = generate_embedding(message)
                    query_embedding_2d = query_embedding.reshape(1, -1).astype('float32')
                    k = min(10, index.ntotal) # Matches more for filtering
                    distances, indices = index.search(query_embedding_2d, k)
                    
                    for idx in indices[0]:
                        idx_int = int(idx)
                        if idx_int in faiss_index_map:
                            chunk_data = faiss_index_map[idx_int]
                            doc_id = chunk_data["documentId"]
                            chunk_text = chunk_data["text"]
                            
                            # Filter by documentId if provided
                            if request.documentId and doc_id != request.documentId:
                                continue
                                
                            if doc_id not in document_ids:
                                document_ids.append(doc_id)
                            retrieved_text += f"\n--- Source Chunk (ID: {doc_id}) ---\n{chunk_text}\n"
                
                # Retrieve session memory (last 5 messages)
                history = []
                if db is not None and request.userId:
                    history_docs = list(db.chat_history.find(
                        {"userId": request.userId}
                    ).sort("timestamp", -1).limit(6)) # Get last 6 (3 pairs)
                    
                    for h in reversed(history_docs):
                        history.append({"role": h["role"], "content": h["content"]})
                
                # Construct combined messages for Grok
                messages = [{"role": "system", "content": SYSTEM_PROMPT}]
                
                # Add history
                messages.extend(history)
                
                # Add current context and prompt
                combined_context = ""
                if context:
                    combined_context += f"Page Context:\n{context}\n\n"
                if retrieved_text:
                    combined_context += f"Library Documents Information:\n{retrieved_text}\n\n"
                
                user_content = f"{combined_context}User Question: {message}"
                messages.append({"role": "user", "content": user_content})
                
                # Call Grok with retry logic
                cache_key = f"chat_{message}_{context}_{request.documentId}"
                ai_reply = cache.get(cache_key)
                
                if not ai_reply:
                    response = grok_chat_completion(messages)
                    ai_reply = response.choices[0].message.content
                    cache.set(cache_key, ai_reply, expire=3600*24) # Cache for 24 hours
                
                # Save to history (non-blocking style)
                if db is not None and request.userId:
                    try:
                        db.chat_history.insert_many([
                            {"userId": request.userId, "role": "user", "content": message, "timestamp": datetime.now()},
                            {"userId": request.userId, "role": "assistant", "content": ai_reply, "timestamp": datetime.now()}
                        ])
                    except Exception as he:
                        print(f"History save error: {he}")
                
                return {
                    "success": True,
                    "response": ai_reply,
                    "message": ai_reply,
                    "documentIds": document_ids
                }
            except Exception as e:
                print(f"Grok error: {e}")

        # Fallback response
        return {
            "success": True,
            "response": f"I understand you're asking about: {message}. For detailed academic assistance, please ensure the Grok AI service is properly configured.",
            "message": f"I understand you're asking about: {message}. For detailed academic assistance, please ensure the Grok AI service is properly configured.",
            "documentIds": []
        }
    except Exception as e:
        print(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/summarize")
async def summarize(request: SummarizeRequest):
    """Summarize document using AI"""
    try:
        document_id = request.documentId
        text = request.text

        # Get text from MongoDB if not provided
        if not text and db is not None:
            doc = db.documents.find_one({"_id": document_id})
            if doc:
                text = doc.get("extractedText", "")

        if not text:
            raise HTTPException(status_code=400, detail="No text available for summarization")

        # Use Grok for summarization if available
        if grok_client:
            try:
                prompt = f"Summarize the following academic document text clearly and concisely:\n\n{text[:10000]}"
                
                cache_key = f"sum_{document_id}_{len(text)}"
                summary = cache.get(cache_key)
                
                if not summary:
                    response = grok_client.chat.completions.create(
                        model=XAI_MODEL,
                        messages=[
                            {"role": "system", "content": "You are an expert academic summarizer."},
                            {"role": "user", "content": prompt}
                        ]
                    )
                    summary = response.choices[0].message.content
                    cache.set(cache_key, summary, expire=3600*48) # Cache for 48 hours
                
                return {
                    "success": True,
                    "summary": summary
                }
            except Exception as e:
                print(f"Grok summarization error: {e}")

        # Simple extractive summarization fallback
        sentences = text.split('.')
        summary = '. '.join(sentences[:3]) + '.'
        if len(summary) > 500:
            summary = summary[:500] + '...'

        return {
            "success": True,
            "summary": summary
        }
    except Exception as e:
        print(f"Summarization error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/explain")
async def explain(request: ExplainRequest):
    """Simplify complex document content (ELI5)"""
    try:
        document_id = request.documentId
        text = request.text
        level = request.level or "beginner"

        # Get text from MongoDB if not provided
        if not text and db is not None:
            doc = db.documents.find_one({"_id": document_id})
            if doc:
                text = doc.get("extractedText", "")

        if not text:
            raise HTTPException(status_code=400, detail="No text available for explanation")

        # Use Grok for simplification
        if grok_client:
            try:
                # Use first 5000 chars for explanation context
                prompt = f"Explain the core concepts of this document as if I am a {level}. Make it simple, clear, and use analogies if helpful.\n\nTEXT:\n{text[:5000]}"
                
                cache_key = f"exp_{document_id}_{level}"
                explanation = cache.get(cache_key)
                
                if not explanation:
                    response = grok_client.chat.completions.create(
                        model=XAI_MODEL,
                        messages=[
                            {"role": "system", "content": "You are a helpful teacher who simplifies complex academic topics."},
                            {"role": "user", "content": prompt}
                        ]
                    )
                    explanation = response.choices[0].message.content
                    cache.set(cache_key, explanation, expire=3600*48)
                
                return {
                    "success": True,
                    "explanation": explanation
                }
            except Exception as e:
                print(f"Grok explanation error: {e}")

        return {
            "success": False,
            "message": "Explanation service currently unavailable"
        }
    except Exception as e:
        print(f"Explain error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/ai/recommendations")
async def get_recommendations(userId: str = None):
    """Get personalized document recommendations"""
    try:
        document_ids = []

        if db is not None:
            # Get user's activity for personalization
            if userId:
                user = db.users.find_one({"_id": userId})
                if user:
                    # Collect queries from search history
                    queries = [s.get("query") for s in user.get("searchHistory", []) if s.get("query")]
                    
                    # Collect document IDs from view and download history
                    interaction_doc_ids = []
                    if user.get("viewHistory"):
                        interaction_doc_ids.extend([str(v.get("documentId")) for v in user.get("viewHistory")])
                    if user.get("downloadHistory"):
                        interaction_doc_ids.extend([str(d.get("documentId")) for d in user.get("downloadHistory")])
                    
                    # Deduplicate and limit interaction IDs to recent ones
                    interaction_doc_ids = list(set(interaction_doc_ids))[-5:]
                    
                    # Find similar documents based on interactions
                    for doc_id in interaction_doc_ids:
                        doc = db.documents.find_one({"_id": doc_id})
                        if doc and doc.get("extractedText"):
                            # Use first chunk or title for similarity search
                            query_text = doc.get("title", "") + " " + doc.get("extractedText", "")[:500]
                            query_embedding = generate_embedding(query_text)
                            query_embedding_2d = query_embedding.reshape(1, -1).astype('float32')
                            
                            if index is not None and index.ntotal > 0:
                                k = min(5, index.ntotal)
                                dists, indices = index.search(query_embedding_2d, k)
                                for idx in indices[0]:
                                    idx_int = int(idx)
                                    if idx_int in faiss_index_map:
                                        sim_doc_id = faiss_index_map[idx_int]["documentId"]
                                        if sim_doc_id != doc_id and sim_doc_id not in document_ids:
                                            document_ids.append(sim_doc_id)

                    # Also use search history
                    if queries:
                        recent_query = queries[-1]
                        query_embedding = generate_embedding(recent_query)
                        query_embedding_2d = query_embedding.reshape(1, -1).astype('float32')
                        if index is not None and index.ntotal > 0:
                            k = min(5, index.ntotal)
                            dists, indices = index.search(query_embedding_2d, k)
                            for idx in indices[0]:
                                idx_int = int(idx)
                                if idx_int in faiss_index_map:
                                    sim_doc_id = faiss_index_map[idx_int]["documentId"]
                                    if sim_doc_id not in document_ids:
                                        document_ids.append(sim_doc_id)

            # Fallback/Supplemental: get recent published documents
            limit = 10
            if len(document_ids) < limit:
                results = db.documents.find({"status": "published"}).sort("createdAt", -1).limit(limit)
                for doc in results:
                    doc_id = str(doc["_id"])
                    if doc_id not in document_ids:
                        document_ids.append(doc_id)

        return {
            "success": True,
            "documentIds": list(set(document_ids))[:10]
        }
    except Exception as e:
        print(f"Recommendations error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

