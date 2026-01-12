# 📡 FlashFact API Reference

Complete API documentation for FlashFact-AI Backend

Base URL: `http://localhost:3000`

---

## 🏥 Health & Status

### Get Service Status
```http
GET /
```

**Response:**
```json
{
  "message": "FlashFact-AI Backend is running",
  "version": "1.0.0",
  "status": "healthy"
}
```

### Detailed Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600.5,
  "mongodb": "connected"
}
```

---

## 📰 News Articles

### Create Article

```http
POST /api/news
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Article Title (10-200 chars)",
  "content": "Article content (min 50 chars)",
  "author": "Author Name (optional)",
  "source": "News Source (optional)",
  "sourceUrl": "https://example.com/article (optional)",
  "category": "politics|technology|business|entertainment|sports|health|science|other",
  "tags": ["tag1", "tag2"]
}
```

**Required Fields:**
- `title` (string, 10-200 chars)
- `content` (string, min 50 chars)

**Optional Fields:**
- `author` (string, max 100 chars)
- `source` (string, max 100 chars)
- `sourceUrl` (valid URL)
- `category` (enum, default: "other")
- `tags` (array of strings)

**Response:** `201 Created`
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "title": "Article Title",
  "content": "Full article content...",
  "summary": "Auto-generated summary...",
  "sentiment": "positive",
  "sentimentScore": 0.987,
  "author": "John Doe",
  "source": "Tech News",
  "sourceUrl": "https://example.com/article",
  "category": "technology",
  "tags": ["ai", "machine-learning"],
  "viewCount": 0,
  "factCheckStatus": "pending",
  "publishedAt": "2024-01-15T10:30:00.000Z",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:05.123Z",
  "id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "excerpt": "Full article content..."
}
```

**Note:** The article is automatically analyzed by the NLP service. The `summary`, `sentiment`, and `sentimentScore` fields are populated asynchronously.

**Validation Errors:** `400 Bad Request`
```json
{
  "errors": [
    {
      "msg": "Title must be 10-200 characters",
      "param": "title",
      "location": "body"
    }
  ]
}
```

---

### Get All Articles

```http
GET /api/news
GET /api/news?page=1&limit=20
GET /api/news?category=technology
GET /api/news?sentiment=positive
GET /api/news?factCheckStatus=verified
```

**Query Parameters:**
- `page` (integer, min: 1, default: 1)
- `limit` (integer, 1-100, default: 20)
- `category` (enum: politics|technology|business|entertainment|sports|health|science|other)
- `sentiment` (enum: positive|negative|neutral)
- `factCheckStatus` (enum: verified|unverified|fake|misleading|pending)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
      "title": "Article Title",
      "content": "Article content...",
      "summary": "Summary...",
      "sentiment": "positive",
      "sentimentScore": 0.987,
      "category": "technology",
      "viewCount": 42,
      "publishedAt": "2024-01-15T10:30:00.000Z",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:35:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

---

### Search Articles

```http
GET /api/news/search?q=climate change
GET /api/news/search?q=AI&category=technology&page=1&limit=10
```

**Query Parameters:**
- `q` (string, required) - Search query
- `page` (integer, default: 1)
- `limit` (integer, 1-100, default: 20)
- `category` (enum, optional)
- `sentiment` (enum, optional)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
      "title": "Climate Change Report",
      "content": "...",
      "summary": "...",
      "score": 1.5  // Text search relevance score
    }
  ]
}
```

**Error:** `400 Bad Request`
```json
{
  "errors": [
    {
      "msg": "Search query is required",
      "param": "q",
      "location": "query"
    }
  ]
}
```

---

### Get Single Article

```http
GET /api/news/:id
```

**Path Parameters:**
- `id` (string, MongoDB ObjectId)

**Response:** `200 OK`
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "title": "Article Title",
  "content": "Full content...",
  "summary": "Summary...",
  "sentiment": "positive",
  "sentimentScore": 0.987,
  "viewCount": 43,  // Automatically incremented
  "publishedAt": "2024-01-15T10:30:00.000Z"
}
```

**Errors:**
- `400 Bad Request` - Invalid ID format
- `404 Not Found` - Article doesn't exist or is deleted

```json
{
  "error": "News article not found"
}
```

**Note:** Each GET request automatically increments the `viewCount`.

---

### Update Article

```http
PUT /api/news/:id
Content-Type: application/json
```

**Path Parameters:**
- `id` (string, MongoDB ObjectId)

**Request Body (all fields optional):**
```json
{
  "title": "Updated Title",
  "content": "Updated content",
  "author": "New Author",
  "source": "Updated Source",
  "sourceUrl": "https://new-source.com",
  "category": "science",
  "tags": ["updated", "tags"],
  "factCheckStatus": "verified"
}
```

**Allowed Fields:**
- `title` (string, 10-200 chars)
- `content` (string, min 50 chars)
- `author`, `source`, `sourceUrl`
- `category` (enum)
- `tags` (array)
- `factCheckStatus` (enum)

**Response:** `200 OK`
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "title": "Updated Title",
  // ... updated fields
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

**Errors:**
- `400 Bad Request` - Validation failed
- `404 Not Found` - Article not found

**Note:** Updating content does NOT automatically re-analyze. Use the `/analyze` endpoint.

---

### Delete Article (Soft Delete)

```http
DELETE /api/news/:id
```

**Path Parameters:**
- `id` (string, MongoDB ObjectId)

**Response:** `200 OK`
```json
{
  "message": "News article deleted successfully"
}
```

**Errors:**
- `400 Bad Request` - Invalid ID
- `404 Not Found` - Article not found

**Note:** This is a soft delete. The article remains in the database with `isDeleted: true` but won't appear in queries.

---

### Re-analyze Article

```http
POST /api/news/:id/analyze
```

**Path Parameters:**
- `id` (string, MongoDB ObjectId)

**Response:** `200 OK`
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "title": "Article Title",
  "content": "Content...",
  "summary": "Newly generated summary...",
  "sentiment": "positive",
  "sentimentScore": 0.991,
  "updatedAt": "2024-01-15T11:15:00.000Z"
}
```

**Errors:**
- `400 Bad Request` - Invalid ID
- `404 Not Found` - Article not found
- `503 Service Unavailable` - NLP service is down

```json
{
  "error": "NLP service unavailable"
}
```

**Use Case:** Re-analyze an article after updating its content, or if the initial analysis failed.

---

## 🤖 NLP Service

Base URL: `http://localhost:8000`

### Service Information

```http
GET /
```

**Response:**
```json
{
  "message": "FlashFact-AI NLP Service is running",
  "version": "1.0.0",
  "status": "healthy",
  "models_loaded": 3,
  "endpoints": {
    "/": "GET - Service information",
    "/health": "GET - Health check",
    "/analyze": "POST - Analyze text for sentiment and generate summary"
  }
}
```

---

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "models": {
    "summarizer": true,
    "sentiment": true,
    "nlp": true
  },
  "version": "1.0.0"
}
```

**Degraded Status:**
```json
{
  "status": "degraded",
  "models": {
    "summarizer": false,
    "sentiment": true,
    "nlp": true
  },
  "version": "1.0.0"
}
```

---

### Analyze Text

```http
POST /analyze
Content-Type: application/json
```

**Request Body:**
```json
{
  "content": "Text to analyze (50-10000 chars)",
  "summary_length": "short|medium|long"
}
```

**Fields:**
- `content` (string, required, 50-10000 chars)
- `summary_length` (string, optional, default: "medium")
  - `"short"` - 20-40 words
  - `"medium"` - 40-80 words
  - `"long"` - 80-130 words

**Response:** `200 OK`
```json
{
  "summary": "Generated summary of the content...",
  "sentiment": "positive",
  "sentiment_score": 0.987,
  "word_count": 245
}
```

**Errors:**

`400 Bad Request` - Validation failed
```json
{
  "detail": "Content cannot be empty or whitespace"
}
```

`503 Service Unavailable` - Models not loaded
```json
{
  "detail": "Models not loaded yet"
}
```

`500 Internal Server Error` - Analysis failed
```json
{
  "detail": "Analysis failed"
}
```

---

### Clear Cache

```http
POST /clear-cache
```

**Response:** `200 OK`
```json
{
  "message": "Cache cleared successfully"
}
```

**Use Case:** Clear the LRU cache if you've updated models or want to force re-analysis of all content.

---

## 🔒 Rate Limiting

All `/api/*` endpoints are rate-limited:
- **Window:** 15 minutes
- **Max Requests:** 100 per IP

**Response when limit exceeded:** `429 Too Many Requests`
```json
{
  "message": "Too many requests from this IP, please try again later."
}
```

**Headers:**
```
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 1705318800
```

---

## ❌ Error Responses

### Standard Error Format

```json
{
  "error": "Human-readable error message"
}
```

### Validation Errors

```json
{
  "errors": [
    {
      "msg": "Validation message",
      "param": "field_name",
      "location": "body|query|params"
    }
  ]
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request (validation failed) |
| `401` | Unauthorized |
| `404` | Not Found |
| `429` | Too Many Requests (rate limited) |
| `500` | Internal Server Error |
| `503` | Service Unavailable (NLP down) |

---

## 🧪 Example Usage (cURL)

### Create and Auto-Analyze Article

```bash
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Breakthrough in Renewable Energy Technology",
    "content": "Scientists have developed a revolutionary solar panel technology that dramatically increases energy efficiency. This groundbreaking innovation could accelerate the transition to renewable energy sources worldwide. The research team believes this will significantly reduce carbon emissions and combat climate change.",
    "author": "Jane Smith",
    "source": "Science Journal",
    "category": "science",
    "tags": ["renewable-energy", "climate", "innovation"]
  }'
```

### Get Articles with Filters

```bash
curl "http://localhost:3000/api/news?category=science&sentiment=positive&page=1&limit=5"
```

### Search Articles

```bash
curl "http://localhost:3000/api/news/search?q=climate%20change&limit=10"
```

### Update Article

```bash
curl -X PUT http://localhost:3000/api/news/65a1b2c3d4e5f6a7b8c9d0e1 \
  -H "Content-Type: application/json" \
  -d '{
    "factCheckStatus": "verified"
  }'
```

### Direct NLP Analysis

```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "content": "This is an incredibly positive article about amazing scientific breakthroughs that will change the world!",
    "summary_length": "short"
  }'
```

---

## 📊 Response Times

**Expected Response Times (development):**
- Health checks: < 10ms
- CRUD operations: 50-200ms
- Search: 100-300ms
- NLP analysis: 2-5 seconds (first time), < 100ms (cached)

**NLP Model Loading Time:**
- Initial startup: 30-60 seconds
- Memory usage: ~1.5GB

---

## 🔐 Authentication (Future)

Currently, UPDATE and DELETE endpoints are open. To enable authentication:

1. Uncomment `authMiddleware` in `index.js`
2. Implement login/register endpoints
3. Add `Authorization: Bearer <token>` header to requests

```http
PUT /api/news/:id
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 📝 Notes

- All timestamps are in ISO 8601 format (UTC)
- MongoDB ObjectIds are 24-character hex strings
- Deleted articles (`isDeleted: true`) are excluded from all queries
- View counts increment automatically on each GET request
- NLP analysis runs asynchronously and may take 2-5 seconds
- Results are cached for improved performance
- Full-text search uses MongoDB text indexes

---

**For more information, see [README.md](README.md) and [SETUP_GUIDE.md](SETUP_GUIDE.md)**

