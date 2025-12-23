import os
import logging
from typing import Optional, List, Dict
from datetime import datetime

# We use FastAPI because it's super fast and easy to use for building APIs in Python.
from fastapi import FastAPI, HTTPException, Depends, Security, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import PlainTextResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Throttling to make sure no one floods our API with too many requests!
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# These are the brains of the operation: Google's Gemini for AI and DuckDuckGo for searching the web.
import google.generativeai as genai
from duckduckgo_search import DDGS

# --- Configuration & Setup ---

# Setting up logging so we can see what's happening in the console.
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI - this is our main app application!
app = FastAPI(
    title="Trade Opportunities API",
    description="AI-powered market analysis for specific sectors in India.",
    version="1.1.0"
)

# --- NEW: CORS Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Rate Limiter (In-memory)
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security Scheme
security = HTTPBearer()

# In-memory session storage (simulating a DB for auth tokens)
# Key: token, Value: username
VALID_TOKENS = {
    "demo-token-123": "admin_user",
    "guest-token-456": "guest_user"
}

# --- Pydantic Models ---

class AnalysisRequest(BaseModel):
    sector: str = Field(..., min_length=3, max_length=50, description="The industry sector to analyze")

class ErrorResponse(BaseModel):
    detail: str

# --- Services ---

class MarketDataService:
    """
    This service is like our researcher. It goes out to the web and finds the latest news.
    """
    
    @staticmethod
    def get_market_data(sector: str) -> str:
        """
        Searches for recent news and market data for the given sector in India.
        We use DuckDuckGo because it's free and easy to access!
        """
        # We build a query string that asks for exactly what we need.
        query = f"latest market trends trade opportunities {sector} sector India {datetime.now().year}"
        logger.info(f"Searching for: {query}")
        
        results_text = ""
        try:
            with DDGS() as ddgs:
                # Fetch top 5 results
                results = list(ddgs.text(query, region='in-en', safesearch='off', max_results=5))
                
                if not results:
                    return "No specific recent data found. Analysis will be based on general knowledge."
                
                for r in results:
                    results_text += f"- Title: {r.get('title', 'N/A')}\n  Snippet: {r.get('body', 'N/A')}\n  Source: {r.get('href', 'N/A')}\n\n"
                    
            return results_text
        except Exception as e:
            logger.error(f"Error fetching market data: {str(e)}")
            # Fallback text if search fails (to prevent API crash)
            return "Real-time data collection failed. Analysis proceeding with general AI knowledge."

class LLMService:
    """
    This service talks to Google Gemini. It's the 'brain' that reads the research and writes the report.
    """

    def __init__(self):
        # We need the API key to talk to Google. Make sure it's in your .env file!
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            logger.warning("Oops! GEMINI_API_KEY is missing. The AI parts won't work.")
        else:
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel('gemini-pro')

    async def analyze_sector(self, sector: str, market_data: str) -> str:
        """
        Generates a markdown report using Gemini.
        """
        if not os.getenv("GEMINI_API_KEY"):
            raise HTTPException(status_code=500, detail="Server configuration error: API Key missing")

        prompt = f"""
        Act as a Senior Trade Analyst. Create a detailed Market Analysis Report for the '{sector}' sector in India.
        
        Use the following recent market data context (if available):
        {market_data}
        
        The output must be a well-structured MARKDOWN report suitable for a .md file.
        
        Structure the report exactly as follows:
        # Market Analysis: {sector.capitalize()} Sector (India)
        
        ## 1. Executive Summary
        Brief overview of the current state of the sector.
        
        ## 2. Key Market Trends
        Analyze 3-4 major trends driving the market currently.
        
        ## 3. Trade Opportunities
        Identify specific import/export or domestic trade opportunities.
        
        ## 4. Challenges & Risks
        Regulatory, economic, or logistical challenges.
        
        ## 5. Future Outlook
        Prediction for the next 12 months.
        
        ---
        *Report Generated via Trade Opportunities API*
        """

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            logger.error(f"LLM Generation failed: {str(e)}")
            raise HTTPException(status_code=502, detail="AI Analysis Service temporarily unavailable")

    # --- NEW: Comparison Feature ---
    async def compare_sectors(self, sector_a: str, sector_b: str, data_a: str, data_b: str) -> str:
        if not os.getenv("GEMINI_API_KEY"):
             raise HTTPException(status_code=500, detail="Server configuration error: API Key missing")
        
        prompt = f"""
        Compare the trade potential of two sectors in India: '{sector_a}' vs '{sector_b}'.
        
        Context for {sector_a}:
        {data_a}
        
        Context for {sector_b}:
        {data_b}
        
        Provide a structured comparison table (Markdown) followed by a verdict on which offers better short-term trade opportunities.
        """
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
             logger.error(f"LLM Comparison failed: {str(e)}")
             raise HTTPException(status_code=502, detail="AI Analysis Service temporarily unavailable")


# Initialize Services
llm_service = LLMService()
data_service = MarketDataService()

# --- Dependencies ---

async def verify_token(credentials: HTTPAuthorizationCredentials = Security(security)):
    """Verifies the Bearer token against in-memory valid tokens."""
    token = credentials.credentials
    if token not in VALID_TOKENS:
        raise HTTPException(
            status_code=401, # Using integer status code directly
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return VALID_TOKENS[token]

# --- Routes ---

@app.get("/", tags=["Health"])
def health_check():
    """Simple health check endpoint."""
    return {"status": "active", "service": "Trade Opportunities API"}

@app.post("/login", tags=["Auth"])
def login_demo():
    """
    Demo endpoint to get valid tokens. 
    In a real app, this would exchange credentials for a dynamic JWT.
    """
    return {
        "message": "Use one of these tokens for the Authorization header (Bearer <token>)",
        "tokens": list(VALID_TOKENS.keys())
    }

@app.get(
    "/analyze/{sector}", 
    tags=["Analysis"],
    response_class=PlainTextResponse,  # Returning raw Markdown text
    dependencies=[Depends(verify_token)]
)
@limiter.limit("5/minute")  # Rate limit: 5 requests per minute per IP
async def analyze_sector(
    request: Request, 
    sector: str
):
    """
    Analyzes a specific sector.
    
    **Flow:**
    1. Validates input & Auth.
    2. Scrapes recent news/data using DuckDuckGo.
    3. Sends data + prompts to Gemini AI.
    4. Returns a downloadable Markdown string.
    """
    
    # 1. Input Validation
    clean_sector = sector.strip()
    # Relaxed validation to allow spaces (e.g., "Information Technology")
    if len(clean_sector) < 3 or not clean_sector.replace(" ", "").isalpha():
        raise HTTPException(status_code=400, detail="Invalid sector name. Use alphabetic characters only.")

    # 2. Data Collection
    logger.info(f"User {request.client.host} requested analysis for {clean_sector}")
    market_context = data_service.get_market_data(clean_sector)

    # 3. AI Analysis
    analysis_report = await llm_service.analyze_sector(clean_sector, market_context)

    # 4. Return result
    return analysis_report

# --- NEW: Comparison Endpoint ---
@app.get(
    "/compare/{sector_a}/{sector_b}",
    tags=["Analysis"],
    response_class=PlainTextResponse,
    dependencies=[Depends(verify_token)]
)
@limiter.limit("3/minute")
async def compare_sectors(request: Request, sector_a: str, sector_b: str):
    """
    Compares two sectors to find the better trade opportunity.
    """
    # Validation
    s1 = sector_a.strip()
    s2 = sector_b.strip()
    
    # Parallel data fetch (simplified as sequential here for safety)
    data_a = data_service.get_market_data(s1)
    data_b = data_service.get_market_data(s2)
    
    report = await llm_service.compare_sectors(s1, s2, data_a, data_b)
    return report

# --- NEW: Trending Endpoint ---
@app.get("/trending", tags=["Market Data"], dependencies=[Depends(verify_token)])
async def get_trending_sectors():
    """
    Returns a list of currently trending sectors (Mocked for speed, can be real search).
    """
    return {
        "trending_india": [
            "Semiconductors", 
            "Green Hydrogen", 
            "Electric Vehicles", 
            "Defense Manufacturing", 
            "Ayush & Wellness"
        ],
        "timestamp": datetime.now().isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)