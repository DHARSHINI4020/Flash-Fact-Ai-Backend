# 🎬 Video Feature Guide

## Overview
FlashFact now automatically generates videos from news articles with AI-powered narration and visual slides!

## Features

✅ **Automatic Video Generation** - Generate videos from any article
✅ **AI Narration** - Text-to-speech audio narration using Google TTS
✅ **Dynamic Backgrounds** - Category-based images from Unsplash
✅ **Auto-Display** - Videos automatically show on your website
✅ **RESTful API** - Easy integration with any frontend

---

## How It Works

### 1. Video Generation Pipeline

```
Article Created → NLP Analysis → Video Generation Request
                                         ↓
                            Video Service (Python)
                                         ↓
                    ┌────────────────────┴────────────────────┐
                    ↓                    ↓                     ↓
            Generate Audio      Create Slides         Add Background
            (Google TTS)        (PIL/Pillow)          (Unsplash API)
                    ↓                    ↓                     ↓
                    └────────────────────┬────────────────────┘
                                         ↓
                            Combine with MoviePy
                                         ↓
                            Save to /generated_videos/
                                         ↓
                            Update Article with videoUrl
```

### 2. File Structure

```
FlashFact-backend/
├── generated_videos/          # Generated video files (served statically)
│   └── article_20251031_124508.mp4
├── temp_assets/               # Temporary files (audio, slides, images)
│   ├── audio_20251031_124508.mp3
│   ├── title_slide_20251031124513.png
│   └── content_slide_20251031124513.png
├── public/                    # Frontend demo files
│   ├── test-video.html       # HTML demo page
│   └── ArticleVideo.jsx      # React component
├── video_service.py          # Video generation service
├── nlp_service.py           # FastAPI service with video endpoint
└── index.js                 # Express server (serves videos)
```

---

## API Endpoints

### Generate Video for Article

**Endpoint:** `POST /api/news/:id/generate-video`

**Description:** Generate a video with narration for an existing article

**Request:**
```bash
curl -X POST http://localhost:3000/api/news/YOUR_ARTICLE_ID/generate-video
```

**Response:**
```json
{
  "success": true,
  "message": "Video generated successfully",
  "videoUrl": "/videos/article_20251031_124508.mp4",
  "videoFilename": "article_20251031_124508.mp4",
  "article": {
    "_id": "YOUR_ARTICLE_ID",
    "title": "Article Title",
    "videoUrl": "/videos/article_20251031_124508.mp4",
    ...
  }
}
```

### Access Video

**Endpoint:** `GET /videos/:filename`

**Description:** Stream or download the generated video

**Example:**
```
http://localhost:3000/videos/article_20251031_124508.mp4
```

---

## Integration Guide

### Option 1: HTML (Simple)

```html
<!DOCTYPE html>
<html>
<head>
    <title>Article with Video</title>
</head>
<body>
    <h1 id="title"></h1>
    
    <video id="video" controls width="100%" style="max-width: 800px;">
        <source id="videoSource" type="video/mp4">
        Your browser doesn't support video.
    </video>
    
    <p id="content"></p>

    <script>
        const API_BASE = 'http://localhost:3000';
        const articleId = 'YOUR_ARTICLE_ID'; // Get from URL params or state
        
        async function loadArticle() {
            const res = await fetch(`${API_BASE}/api/news/${articleId}`);
            const article = await res.json();
            
            document.getElementById('title').textContent = article.title;
            document.getElementById('content').textContent = article.content;
            
            if (article.videoUrl) {
                document.getElementById('videoSource').src = 
                    `${API_BASE}${article.videoUrl}`;
                document.getElementById('video').load();
            } else {
                document.getElementById('video').style.display = 'none';
            }
        }
        
        loadArticle();
    </script>
</body>
</html>
```

### Option 2: React Component

```jsx
import React, { useState, useEffect } from 'react';

const ArticleWithVideo = ({ articleId }) => {
  const [article, setArticle] = useState(null);
  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3000';
  
  useEffect(() => {
    fetch(`${API_BASE}/api/news/${articleId}`)
      .then(res => res.json())
      .then(data => setArticle(data));
  }, [articleId]);
  
  const generateVideo = async () => {
    const res = await fetch(
      `${API_BASE}/api/news/${articleId}/generate-video`,
      { method: 'POST' }
    );
    const result = await res.json();
    setArticle(prev => ({ ...prev, videoUrl: result.videoUrl }));
  };
  
  if (!article) return <div>Loading...</div>;
  
  return (
    <div>
      <h1>{article.title}</h1>
      
      {article.videoUrl ? (
        <video controls width="100%">
          <source src={`${API_BASE}${article.videoUrl}`} type="video/mp4" />
        </video>
      ) : (
        <button onClick={generateVideo}>
          Generate Video
        </button>
      )}
      
      <p>{article.content}</p>
    </div>
  );
};

export default ArticleWithVideo;
```

### Option 3: Vue Component

```vue
<template>
  <div>
    <h1>{{ article?.title }}</h1>
    
    <video v-if="article?.videoUrl" controls width="100%">
      <source :src="`${apiBase}${article.videoUrl}`" type="video/mp4">
    </video>
    
    <button v-else @click="generateVideo">Generate Video</button>
    
    <p>{{ article?.content }}</p>
  </div>
</template>

<script>
export default {
  props: ['articleId'],
  data() {
    return {
      article: null,
      apiBase: 'http://localhost:3000'
    };
  },
  mounted() {
    this.loadArticle();
  },
  methods: {
    async loadArticle() {
      const res = await fetch(`${this.apiBase}/api/news/${this.articleId}`);
      this.article = await res.json();
    },
    async generateVideo() {
      const res = await fetch(
        `${this.apiBase}/api/news/${this.articleId}/generate-video`,
        { method: 'POST' }
      );
      const result = await res.json();
      this.article.videoUrl = result.videoUrl;
    }
  }
};
</script>
```

---

## Testing

### 1. Start the Backend Services

```bash
# Terminal 1: Start Node.js server
npm start

# Terminal 2: Start NLP service
cd venv/Scripts
activate
cd ../..
python nlp_service.py
```

### 2. Test with the Demo Page

Open your browser and navigate to:
```
http://localhost:3000/test-video.html
```

### 3. Test with cURL

```bash
# Get all articles
curl http://localhost:3000/api/news

# Get specific article
curl http://localhost:3000/api/news/YOUR_ARTICLE_ID

# Generate video for article
curl -X POST http://localhost:3000/api/news/YOUR_ARTICLE_ID/generate-video

# Access video directly
curl http://localhost:3000/videos/article_20251031_124508.mp4 --output test.mp4
```

---

## Configuration

### Video Settings

Edit `video_service.py` to customize:

```python
class VideoGenerator:
    def __init__(self):
        self.output_dir = "generated_videos"  # Change output directory
        self.temp_dir = "temp_assets"         # Change temp directory
        self.unsplash_url = "https://source.unsplash.com/1920x1080/?"
```

### Video Parameters

In `generate_video()` method:
```python
# Title slide duration
title_clip = self._create_title_slide(
    article_data['title'], 
    bg_image,
    duration=3  # Change duration (seconds)
)

# Video quality
final_video.write_videofile(
    video_path,
    fps=24,              # Frames per second
    codec='libx264',     # Video codec
    audio_codec='aac',   # Audio codec
    bitrate='5000k'      # Add bitrate for quality control
)
```

### Category Images

Customize background images in `_get_background_image()`:
```python
search_terms = {
    'technology': 'technology,innovation',
    'science': 'science,research',
    'politics': 'politics,government',
    # Add your categories here
}
```

---

## Auto-Generate on Article Creation (Optional)

To automatically generate videos when articles are created, add this to `index.js`:

```javascript
// In POST /api/news endpoint, after NLP analysis
if (nlpResult) {
  news.summary = nlpResult.summary;
  news.sentiment = nlpResult.sentiment;
  news.sentimentScore = nlpResult.sentiment_score;
  await news.save();
  
  // Auto-generate video (non-blocking)
  axios.post(
    `${process.env.NLP_SERVICE_URL}/generate-video`,
    { 
      title: news.title,
      content: news.content,
      summary: news.summary,
      category: news.category
    },
    { timeout: 180000 }
  )
  .then(videoResponse => {
    news.videoUrl = `/videos/${videoResponse.data.video_filename}`;
    return news.save();
  })
  .catch(err => {
    logger.error(`Video generation failed for ${news._id}:`, err);
    // Continue without video
  });
}
```

---

## Troubleshooting

### Video Not Showing

1. **Check if video file exists:**
   ```bash
   ls generated_videos/
   ```

2. **Check videoUrl in database:**
   ```javascript
   // Should be: /videos/filename.mp4
   // NOT: http://localhost:5000/videos/filename.mp4
   ```

3. **Check static file serving:**
   ```javascript
   // In index.js
   app.use('/videos', express.static('generated_videos'));
   ```

4. **Check CORS settings:**
   ```javascript
   // Allow your frontend origin
   const allowedOrigins = ['http://localhost:3000', 'http://localhost:3001'];
   ```

### Video Generation Fails

1. **Check Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Check NLP service is running:**
   ```bash
   curl http://localhost:5000/health
   ```

3. **Check logs:**
   ```bash
   tail -f nlp_service.log
   ```

### Video Won't Play in Browser

1. **Check video codec compatibility**
   - Use H.264 codec (most compatible)
   - Use AAC audio codec

2. **Check file permissions:**
   ```bash
   chmod 644 generated_videos/*.mp4
   ```

3. **Try different browser** (Chrome, Firefox, Safari)

---

## Performance Tips

1. **Video Generation Time:** 
   - Typically takes 10-30 seconds per video
   - Depends on article length and system resources

2. **Storage Management:**
   - Videos are ~1-5 MB each
   - Consider cleanup script for old videos:
   ```bash
   # Delete videos older than 30 days
   find generated_videos/ -name "*.mp4" -mtime +30 -delete
   ```

3. **Caching:**
   - Browser automatically caches videos
   - Use CDN for production deployments

---

## Production Deployment

### Environment Variables

```bash
# .env
PORT=3000
NLP_SERVICE_URL=http://localhost:5000
MONGODB_URI=mongodb://localhost:27017/flashfact
ALLOWED_ORIGINS=https://your-frontend-domain.com
```

### Nginx Configuration (Optional)

```nginx
location /videos/ {
    alias /path/to/generated_videos/;
    add_header Cache-Control "public, max-age=31536000";
    add_header Accept-Ranges bytes;
}
```

### PM2 Process Manager

```bash
# ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'flashfact-backend',
      script: 'index.js',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'nlp-service',
      script: 'nlp_service.py',
      interpreter: 'python',
      env: {
        PYTHONUNBUFFERED: 1
      }
    }
  ]
};

# Start services
pm2 start ecosystem.config.js
```

---

## Support

For issues or questions:
- Check logs: `combined.log`, `nlp_service.log`
- Test demo page: `http://localhost:3000/test-video.html`
- Review API docs: `API_REFERENCE.md`

Happy video generation! 🎬✨

