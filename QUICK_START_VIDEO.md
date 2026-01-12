# 🚀 Quick Start: Testing Video Feature

## Step 1: Start Backend Services

### Terminal 1 - Node.js Server
```bash
cd C:\Users\divya\Desktop\FlashFact-backend
npm start
```
You should see:
```
Server running on http://localhost:3000
```

### Terminal 2 - Python NLP Service
```bash
cd C:\Users\divya\Desktop\FlashFact-backend
venv\Scripts\activate
python nlp_service.py
```
You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:5000
```

---

## Step 2: Create a Test Article

```bash
# Create an article
curl -X POST http://localhost:3000/api/news ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"AI Revolution in Healthcare\",\"content\":\"Artificial intelligence is transforming healthcare through advanced diagnostic tools, personalized treatment plans, and predictive analytics. Machine learning algorithms can now detect diseases earlier and more accurately than ever before.\",\"category\":\"health\"}"
```

**Save the article ID from the response!** Example: `"_id": "67890abcdef12345"`

---

## Step 3: Generate Video

```bash
# Replace YOUR_ARTICLE_ID with the actual ID from step 2
curl -X POST http://localhost:3000/api/news/YOUR_ARTICLE_ID/generate-video
```

This will take 10-30 seconds. You should see:
```json
{
  "success": true,
  "message": "Video generated successfully",
  "videoUrl": "/videos/article_20251101_123456.mp4",
  "videoFilename": "article_20251101_123456.mp4"
}
```

---

## Step 4: View the Video

### Option A: Web Browser (Recommended)
Open your browser and go to:
```
http://localhost:3000/test-video.html
```

Then paste your article ID and click "Load Article"

### Option B: Direct Video URL
```
http://localhost:3000/videos/article_20251101_123456.mp4
```

### Option C: HTML Video Tag
```html
<video controls width="800">
  <source src="http://localhost:3000/videos/article_20251101_123456.mp4" type="video/mp4">
</video>
```

---

## Step 5: Get All Articles with Videos

```bash
curl http://localhost:3000/api/news
```

Look for articles that have `"videoUrl": "/videos/..."` in the response.

---

## Complete Example Workflow

```bash
# 1. Create article and save the ID
$response = Invoke-RestMethod -Uri "http://localhost:3000/api/news" -Method POST -ContentType "application/json" -Body '{"title":"Breaking: New Technology Unveiled","content":"Scientists have unveiled groundbreaking technology that could revolutionize how we interact with computers. This innovation combines artificial intelligence with quantum computing to achieve unprecedented processing speeds and capabilities.","category":"technology"}'

$articleId = $response._id
Write-Host "Article ID: $articleId"

# 2. Generate video (wait for it to complete)
Invoke-RestMethod -Uri "http://localhost:3000/api/news/$articleId/generate-video" -Method POST

# 3. Get the article with video URL
Invoke-RestMethod -Uri "http://localhost:3000/api/news/$articleId"

# 4. Open in browser
Start-Process "http://localhost:3000/test-video.html"
```

---

## What You Should See

### 1. In Terminal (NLP Service)
```
INFO:     Starting video generation for ID: 20251101_123456
INFO:     Generating audio narration...
INFO:     Fetching background image...
INFO:     Creating title slide...
INFO:     Creating content slides...
INFO:     Combining video clips...
INFO:     Adding audio narration...
INFO:     Rendering video to generated_videos/article_20251101_123456.mp4...
INFO:     Video generated successfully
```

### 2. In Browser
- Article title at the top
- Category and sentiment badges
- **VIDEO PLAYER** with controls
- Article summary below video
- Full article content

### 3. Generated Files
```
FlashFact-backend/
├── generated_videos/
│   └── article_20251101_123456.mp4  ← Your video!
└── temp_assets/
    ├── audio_20251101_123456.mp3
    ├── title_slide_20251101123456.png
    └── content_slide_20251101123456.png
```

---

## Troubleshooting

### "Cannot connect to MongoDB"
```bash
# Make sure MongoDB is running
# Check your .env file has correct MONGODB_URI
```

### "NLP service unavailable"
```bash
# Make sure Python service is running on port 5000
curl http://localhost:5000/health
```

### "Video not found"
```bash
# Check if video file exists
dir generated_videos
```

### Video doesn't play
- Try different browser (Chrome recommended)
- Check video file isn't corrupted: open directly in VLC
- Check console for errors (F12 in browser)

---

## Next Steps

1. ✅ **Integrate with your frontend** - Use the React component or HTML example
2. ✅ **Auto-generate videos** - Add to article creation workflow
3. ✅ **Customize videos** - Edit video_service.py settings
4. ✅ **Add video thumbnails** - Generate preview images
5. ✅ **Deploy to production** - Follow VIDEO_FEATURE.md guide

---

## Need Help?

- Test page: http://localhost:3000/test-video.html
- API docs: http://localhost:3000/
- Logs: Check `combined.log` and `nlp_service.log`

Enjoy your AI-powered video generation! 🎬✨

