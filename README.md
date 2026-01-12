# 📰 FlashFact-AI Backend

**AI-Powered News Analysis Platform with NLP Capabilities**

FlashFact is a production-ready dual-backend system for managing and analyzing news articles using advanced Natural Language Processing. It combines a Node.js REST API with a Python NLP microservice to provide automatic sentiment analysis and text summarization.

---

## 🌟 Features

### Core Capabilities
- ✅ **CRUD Operations** - Full news article management
- 🤖 **AI Analysis** - Automatic sentiment analysis and summarization
- 🎬 **Auto Video Generation** - Videos automatically generated when searching articles
- 🔍 **Full-Text Search** - Search articles by keywords
- 📊 **Pagination & Filtering** - Filter by category, sentiment, and fact-check status
- 🛡️ **Security** - Helmet.js, CORS, rate limiting
- 📝 **Logging** - Winston-based comprehensive logging
- ✔️ **Validation** - Express-validator for input validation
- 🗃️ **Soft Delete** - Articles are never permanently deleted
- 📈 **View Tracking** - Automatic view count tracking

### NLP Features
- **Sentiment Analysis** - DistilBERT-based sentiment detection (positive/negative)
- **Text Summarization** - DistilBART-based automatic summarization
- **Configurable Summary Length** - Short, medium, or long summaries
- **Caching** - LRU cache for repeated content analysis
- **Health Monitoring** - Dedicated health check endpoints

---

## 🏗️ Architecture

```
┌─────────────────────────────┐
│   Node.js Express API       │  ← Port 3000
│   (CRUD + Orchestration)    │
├─────────────────────────────┤
│      MongoDB Atlas          │
└──────────────┬──────────────┘
               │
               │ HTTP Requests
               ↓
┌─────────────────────────────┐
│  Python FastAPI Service     │  ← Port 8000
│  (NLP Processing)           │
└─────────────────────────────┘
```

---

## 📋 Prerequisites

- **Node.js** v18+ (for Express backend)
- **Python** 3.11+ (for NLP service)
- **MongoDB** v6+ (local or Atlas)
- **2GB RAM** minimum (for NLP models)
- **npm** or **yarn**

---

## 🚀 Quick Start

### 1. Clone and Setup

```bash
cd FlashFact-backend
```

### 2. Install Node.js Dependencies

```bash
npm install
```

### 3. Install Python Dependencies

```bash
# Activate virtual environment
.\venv\Scripts\Activate.ps1  # Windows PowerShell
# OR
source venv/bin/activate     # Linux/Mac

# Install Python packages (if not already installed)
pip install fastapi uvicorn transformers spacy torch
python -m spacy download en_core_web_sm
```

### 4. Create Environment File

Create a `.env` file in the root directory:

```bash
# Server Configuration
NODE_ENV=development
PORT=3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/flashfactdb

# NLP Service Configuration
NLP_SERVICE_URL=http://localhost:8000

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

### 5. Start MongoDB

```bash
# Windows
net start MongoDB

# Linux/Mac with systemd
sudo systemctl start mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 6. Start Both Services

**Terminal 1 - Node.js Backend:**
```bash
npm start
# Or for development with auto-reload:
npm run dev
```

**Terminal 2 - Python NLP Service:**
```bash
.\venv\Scripts\Activate.ps1
python -m uvicorn nlp_service:app --reload --port 8000
```

### 7. Verify Everything is Running

- **Node.js API**: http://localhost:3000
- **Python NLP**: http://localhost:8000
- **Health Check**: http://localhost:3000/api/health

---

## 📡 API Endpoints

### News Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Service health check |
| `GET` | `/api/health` | Detailed health status |
| `POST` | `/api/news` | Create article (with auto-analysis) |
| `GET` | `/api/news` | Get all articles (paginated) |
| `GET` | `/api/news/search?q=query` | Search articles |
| `GET` | `/api/news/:id` | Get single article |
| `PUT` | `/api/news/:id` | Update article |
| `DELETE` | `/api/news/:id` | Soft delete article |
| `POST` | `/api/news/:id/analyze` | Re-analyze article |

### NLP Service

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Service information |
| `GET` | `/health` | Health check |
| `POST` | `/analyze` | Analyze text content |
| `POST` | `/clear-cache` | Clear analysis cache |

---

## 📝 Usage Examples

### Create a News Article

```bash
POST http://localhost:3000/api/news
Content-Type: application/json

{
  "title": "Breaking: Scientists Discover New Species",
  "content": "Scientists have made a groundbreaking discovery in the Amazon rainforest. A new species of dolphin has been identified, marking a significant milestone in marine biology. This discovery highlights the importance of conservation efforts in protecting biodiversity.",
  "author": "Jane Doe",
  "source": "Science Daily",
  "category": "science",
  "tags": ["science", "discovery", "environment"]
}
```

**Response (with automatic NLP analysis):**
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "title": "Breaking: Scientists Discover New Species",
  "content": "...",
  "summary": "Scientists discovered new species dolphin Amazon rainforest marking milestone marine biology.",
  "sentiment": "positive",
  "sentimentScore": 0.987,
  "category": "science",
  "viewCount": 0,
  "publishedAt": "2024-01-15T10:30:00.000Z",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:05.000Z"
}
```

### Get Articles with Filters

```bash
GET http://localhost:3000/api/news?page=1&limit=20&category=science&sentiment=positive
```

### Search Articles

```bash
GET http://localhost:3000/api/news/search?q=climate change&page=1&limit=10
```

### Direct NLP Analysis

```bash
POST http://localhost:8000/analyze
Content-Type: application/json

{
  "content": "This is an amazing breakthrough in science that will change everything!",
  "summary_length": "short"
}
```

---

## 🗂️ Project Structure

```
FlashFact-backend/
├── index.js                 # Main Express server
├── db.js                    # MongoDB connection
├── nlp_service.py           # Python NLP microservice
├── package.json             # Node.js dependencies
├── .env                     # Environment variables
├── .gitignore               # Git ignore rules
├── README.md                # This file
│
├── models/
│   └── News.js             # Mongoose schema
│
├── middleware/
│   └── auth.js             # Authentication middleware
│
├── utils/
│   └── logger.js           # Winston logger configuration
│
├── venv/                   # Python virtual environment
├── node_modules/           # Node.js packages
│
├── Fake.csv                # Fake news training data (23k articles)
└── True.csv                # Real news training data (21k articles)
```

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment (development/production) | `development` |
| `PORT` | Node.js server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/flashfactdb` |
| `NLP_SERVICE_URL` | Python NLP service URL | `http://localhost:8000` |
| `JWT_SECRET` | Secret key for JWT tokens | Required |
| `ALLOWED_ORIGINS` | CORS allowed origins (comma-separated) | `http://localhost:3000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `LOG_LEVEL` | Logging level (info/debug/error) | `info` |

---

## 🛡️ Security Features

- **Helmet.js** - Secure HTTP headers
- **CORS** - Configurable cross-origin resource sharing
- **Rate Limiting** - Prevent API abuse (100 requests/15min)
- **Input Validation** - Express-validator for all inputs
- **Authentication Ready** - JWT middleware scaffolded
- **Soft Delete** - No permanent data loss
- **Error Handling** - Comprehensive error handling
- **Logging** - All requests and errors logged

---

## 📊 Database Schema

### News Article Schema

```javascript
{
  title: String (required, 10-200 chars),
  content: String (required, min 50 chars),
  summary: String (max 500 chars),
  sentiment: String (positive/negative/neutral),
  sentimentScore: Number (0-1),
  author: String,
  source: String,
  sourceUrl: String (validated URL),
  category: String (enum),
  tags: [String],
  factCheckStatus: String (verified/unverified/fake/misleading/pending),
  fakeNewsScore: Number (0-1),
  viewCount: Number (default 0),
  publishedAt: Date,
  isDeleted: Boolean (default false),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

---

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Lint code
npm run lint

# Format code
npm run format
```

---

## 📦 Production Deployment

### MongoDB Atlas Setup

1. Create a MongoDB Atlas cluster
2. Get connection string
3. Update `MONGODB_URI` in `.env`

### Node.js Deployment (Heroku/Railway/Render)

```bash
# Build for production
NODE_ENV=production npm start

# Or use process manager
npm install -g pm2
pm2 start index.js --name flashfact-api
```

### Python NLP Deployment

```bash
# Install gunicorn for production
pip install gunicorn

# Run with gunicorn
gunicorn nlp_service:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Docker Deployment (Optional)

Create `Dockerfile.nodejs`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

Create `Dockerfile.python`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN python -m spacy download en_core_web_sm
COPY nlp_service.py .
EXPOSE 8000
CMD ["uvicorn", "nlp_service:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Check MongoDB is running
mongosh

# Check connection string
echo $MONGODB_URI
```

### NLP Models Not Loading
```bash
# Reinstall models
pip install --upgrade transformers
python -m spacy download en_core_web_sm
```

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

---

## 🚧 Future Enhancements

- [ ] **Fake News Detection** - Train classifier using Fake.csv/True.csv
- [ ] **User Authentication** - Complete JWT implementation
- [ ] **Video/Audio URLs** - Multimedia content support
- [ ] **Real-time Updates** - WebSocket for live news feed
- [ ] **Caching Layer** - Redis for performance
- [ ] **Elasticsearch** - Advanced search capabilities
- [ ] **API Documentation** - Swagger/OpenAPI spec
- [ ] **Unit Tests** - Jest test suite
- [ ] **CI/CD** - GitHub Actions pipeline

---

## 📄 License

ISC

---

## 👥 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📧 Contact

For questions or support, please open an issue in the repository.

---

**Built with ❤️ using Node.js, Python, MongoDB, and AI**

