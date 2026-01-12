from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, field_validator
from transformers import pipeline
import spacy 
import logging
from functools import lru_cache
import os
from contextlib import asynccontextmanager
from video_service import VideoGenerator

# Logging configuration
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('nlp_service.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Global models dictionary
models = {}

# Global video generator
video_generator = None

# Startup and shutdown lifecycle
@asynccontextmanager
async def lifespan(app: FastAPI):
    global video_generator
    
    # Startup: Load models
    logger.info("Loading NLP models...")
    try:
        # Load models (CPU only for now)
        models['summarizer'] = pipeline(
            "summarization",
            model="sshleifer/distilbart-cnn-12-6"
        )
        models['sentiment'] = pipeline(
            "sentiment-analysis",
            model="distilbert-base-uncased-finetuned-sst-2-english"
        )
        models['nlp'] = spacy.load("en_core_web_sm")
        
        logger.info("All models loaded successfully")
        
        # Initialize video generator
        logger.info("Initializing video generator...")
        video_generator = VideoGenerator()
        logger.info("Video generator ready")
        
    except Exception as e:
        logger.error(f"Failed to load models: {str(e)}")
        raise
    
    yield  # Server runs
    
    # Shutdown: Cleanup
    logger.info("Shutting down NLP service...")
    models.clear()
    video_generator = None

# Initialize FastAPI with lifespan
app = FastAPI(
    title="FlashFact NLP Service",
    description="AI-powered text analysis for news articles",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration - restrict to specific origins in production
allowed_origins = os.getenv('ALLOWED_ORIGINS', 'http://localhost:3000').split(',')
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Request models with validation
class TextData(BaseModel):
    content: str = Field(
        ...,
        min_length=50,
        max_length=10000,
        description="Text content to analyze"
    )
    summary_length: str = Field(
        default="medium",
        description="Summary length: short, medium, or long"
    )
    
    @field_validator('content')
    @classmethod
    def content_must_not_be_empty(cls, v):
        if not v.strip():
            raise ValueError('Content cannot be empty or whitespace')
        return v.strip()
    
    @field_validator('summary_length')
    @classmethod
    def validate_summary_length(cls, v):
        if v not in ['short', 'medium', 'long']:
            return 'medium'
        return v

# Response model
class AnalysisResponse(BaseModel):
    summary: str
    sentiment: str
    sentiment_score: float
    word_count: int

@app.get("/")
async def root():
    return {
        "message": "FlashFact-AI NLP Service is running",
        "version": "1.0.0",
        "status": "healthy",
        "models_loaded": len(models),
        "endpoints": {
            "/": "GET - Service information",
            "/health": "GET - Health check",
            "/analyze": "POST - Analyze text for sentiment and generate summary"
        }
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    models_status = {
        "summarizer": "summarizer" in models,
        "sentiment": "sentiment" in models,
        "nlp": "nlp" in models
    }
    
    all_loaded = all(models_status.values())
    
    return {
        "status": "healthy" if all_loaded else "degraded",
        "models": models_status,
        "version": "1.0.0"
    }

def perform_analysis(content: str, summary_length: str):
    """Core analysis logic"""
    # Get summarization parameters
    length_params = {
        "short": (20, 40),
        "medium": (40, 80),
        "long": (80, 130)
    }
    min_len, max_len = length_params.get(summary_length, (40, 80))
    
    # Preprocessing with spaCy
    doc = models['nlp'](content)
    cleaned_text = " ".join([
        token.lemma_ for token in doc 
        if not token.is_stop and not token.is_punct and not token.is_space
    ])
    
    # Use original if cleaned text is too short
    if len(cleaned_text.split()) < 20:
        cleaned_text = content
    
    # Summarization with error handling
    try:
        summary_result = models['summarizer'](
            cleaned_text,
            max_length=max_len,
            min_length=min_len,
            do_sample=False,
            truncation=True
        )
        summary_text = summary_result[0]['summary_text']
    except Exception as e:
        logger.error(f"Summarization error: {str(e)}")
        # Fallback: use first N words
        words = content.split()
        summary_text = ' '.join(words[:50]) + ('...' if len(words) > 50 else '')
    
    # Sentiment analysis (BERT models have 512 token limit)
    try:
        sentiment_result = models['sentiment'](
            content[:512],
            truncation=True
        )[0]
        sentiment_label = sentiment_result['label'].lower()
        sentiment_score = sentiment_result['score']
    except Exception as e:
        logger.error(f"Sentiment analysis error: {str(e)}")
        sentiment_label = "neutral"
        sentiment_score = 0.5
    
    # Word count
    word_count = len(content.split())
    
    return {
        "summary": summary_text,
        "sentiment": sentiment_label,
        "sentiment_score": round(sentiment_score, 3),
        "word_count": word_count
    }

# Cache for repeated content
@lru_cache(maxsize=100)
def cached_analysis(content_hash: str, content: str, summary_length: str):
    """Cache analysis results to avoid reprocessing same content"""
    return perform_analysis(content, summary_length)

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze(data: TextData):
    """
    Analyze news article content for sentiment and generate summary.
    
    - **content**: The article text (50-10000 characters)
    - **summary_length**: Desired summary length (short/medium/long)
    
    Returns:
    - **summary**: Generated summary of the content
    - **sentiment**: Detected sentiment (positive/negative)
    - **sentiment_score**: Confidence score (0-1)
    - **word_count**: Number of words in original content
    """
    try:
        logger.info(f"Analyzing content of length {len(data.content)}")
        
        # Check if models are loaded
        if not models:
            raise HTTPException(status_code=503, detail="Models not loaded yet")
        
        # Create hash for caching
        content_hash = str(hash(data.content))
        
        # Perform analysis (with caching)
        result = cached_analysis(content_hash, data.content, data.summary_length)
        
        logger.info("Analysis completed successfully")
        return result
        
    except ValueError as ve:
        logger.error(f"Validation error: {str(ve)}")
        raise HTTPException(status_code=400, detail=str(ve))
    
    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Analysis failed")

@app.post("/clear-cache")
async def clear_cache():
    """Clear the analysis cache"""
    cached_analysis.cache_clear()
    logger.info("Cache cleared")
    return {"message": "Cache cleared successfully"}

# Video generation request model
class VideoRequest(BaseModel):
    title: str = Field(..., min_length=10, max_length=200)
    content: str = Field(..., min_length=50, max_length=10000)
    summary: str = Field(default="", max_length=500)
    category: str = Field(default="other")
    
    @field_validator('category')
    @classmethod
    def validate_category(cls, v):
        valid_categories = ['politics', 'technology', 'business', 'entertainment', 
                           'sports', 'health', 'science', 'other']
        if v not in valid_categories:
            return 'other'
        return v

@app.post("/generate-video")
async def generate_video(request: VideoRequest):
    """
    Generate video with audio narration from article content
    
    - **title**: Article title (10-200 chars)
    - **content**: Full article content
    - **summary**: Optional summary (will be generated if not provided)
    - **category**: Article category for background image
    
    Returns:
    - **video_filename**: Name of generated video file
    - **video_url**: URL to access the video
    - **duration**: Estimated video duration
    """
    try:
        logger.info(f"[VIDEO] Starting generation for: {request.title[:50]}...")
        
        # Check if video generator is available
        if not video_generator:
            logger.error("[VIDEO] Video generator not initialized")
            raise HTTPException(status_code=503, detail="Video generator not initialized")
        
        # Use provided summary or generate one
        if not request.summary and models:
            logger.info("[VIDEO] No summary provided, generating one...")
            try:
                analysis = perform_analysis(request.content, "short")
                summary = analysis['summary']
            except Exception as e:
                logger.warning(f"[VIDEO] Summary generation failed, using truncated content: {str(e)}")
                summary = request.content[:300]
        else:
            summary = request.summary if request.summary else request.content[:300]
        
        # Prepare article data
        article_data = {
            'title': request.title,
            'content': request.content,
            'summary': summary,
            'category': request.category
        }
        
        # Generate video
        logger.info(f"[VIDEO] Rendering video...")
        video_path = video_generator.generate_video(article_data)
        video_filename = os.path.basename(video_path)
        
        # Get video file size
        video_size = os.path.getsize(video_path)
        video_size_mb = round(video_size / (1024 * 1024), 2)
        
        logger.info(f"[VIDEO] ✅ Success: {video_filename} ({video_size_mb}MB)")
        
        return {
            "success": True,
            "video_filename": video_filename,
            "video_url": f"/videos/{video_filename}",
            "video_size_mb": video_size_mb,
            "message": "Video generated successfully"
        }
        
    except ValueError as ve:
        logger.error(f"[VIDEO] Validation error: {str(ve)}")
        raise HTTPException(status_code=400, detail=str(ve))
    
    except HTTPException:
        raise
    
    except Exception as e:
        logger.error(f"[VIDEO] ❌ Generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Video generation failed: {str(e)}")

@app.get("/videos/{filename}")
async def serve_video(filename: str):
    """
    Serve generated video files
    """
    video_path = os.path.join("generated_videos", filename)
    
    if not os.path.exists(video_path):
        raise HTTPException(status_code=404, detail="Video not found")
    
    return FileResponse(
        video_path,
        media_type="video/mp4",
        filename=filename
    )

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {str(exc)}")
    return {"detail": "Internal server error"}
