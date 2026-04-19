# Self-Host Reddit Archive

A lightning-fast, searchable archive of the entire Reddit dataset. Deploy your own instance with full-text search, advanced filtering, and cross-subreddit analytics.

## Problem Solved

Reddit's official search is limited, historical data isn't accessible, and major subreddits are increasingly paywalled or restricted. This project delivers a complete, searchable backup that users can self-host to study communities, conduct research, or preserve digital culture.

## Architecture

```svg
<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="800" height="450" fill="#f8f9fa"/>
  
  <!-- Title -->
  <text x="400" y="30" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#2d3748">
    Self-Host Reddit Archive Architecture
  </text>
  
  <!-- Frontend Layer -->
  <g>
    <rect x="50" y="60" width="700" height="80" rx="8" fill="#e6f3ff" stroke="#4299e1" stroke-width="2"/>
    <text x="75" y="85" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#2b6cb0">
      Frontend (Next.js → Vercel)
    </text>
    <text x="75" y="105" font-family="Arial, sans-serif" font-size="12" fill="#4a5568">
      • Search interface with post previews
    </text>
    <text x="75" y="120" font-family="Arial, sans-serif" font-size="12" fill="#4a5568">
      • Advanced filters and pagination
    </text>
  </g>
  
  <!-- API Layer -->
  <g>
    <rect x="50" y="160" width="700" height="120" rx="8" fill="#f0fff4" stroke="#38a169" stroke-width="2"/>
    <text x="75" y="185" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#22543d">
      API Layer (FastAPI → Python)
    </text>
    <text x="75" y="205" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • RESTful search endpoints
    </text>
    <text x="75" y="220" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • Full-text search with FTS5
    </text>
    <text x="75" y="235" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • Comment threading and replies
    </text>
    <text x="75" y="250" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • Aggregated analytics
    </text>
  </g>
  
  <!-- Database Layer -->
  <g>
    <rect x="150" y="300" width="500" height="100" rx="8" fill="#fff5f5" stroke="#e53e3e" stroke-width="2"/>
    <text x="175" y="325" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#c53030">
      Database & Data Pipeline
    </text>
    <text x="175" y="345" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • SQLite database (posts + comments)
    </text>
    <text x="175" y="360" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • Docker image with baked-in data
    </text>
    <text x="175" y="375" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • GitHub Container Registry distribution
    </text>
    <text x="175" y="390" font-family="Arial, sans-serif" font-size="12" fill="#2d3748">
      • S3 pre-signed download URLs
    </text>
  </g>
  
  <!-- Connection arrows -->
  <g stroke="#4a5568" stroke-width="2" marker-end="url(#arrowhead)">
    <line x1="400" y1="140" x2="400" y2="160"/>
    <line x1="400" y1="280" x2="400" y2="300"/>
  </g>
  
  <!-- Arrow markers -->
  <defs>
    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
      <polygon points="0 0, 10 3.5, 0 7" fill="#4a5568"/>
    </marker>
  </defs>
</svg>
```

## Features

- **Full-text search** across posts and comments
- **Advanced filtering** by subreddit, date range, author, score
- **Cross-reference** comments with parent posts
- **Responsive web interface** with modern design
- **Docker deployment** with pre-downloaded dataset
- **GitHub Actions** for automated container builds

## Installation

### Quick Start (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/your-username/self-host-reddit-archive.git
cd self-host-reddit-archive

# 2. Install dependencies
npm install
cd api && pip install -r requirements.txt && cd ..

# 3. Download the database (placeholder script)
./scripts/download-db.sh

# 4. Start development
npm run dev
```

### Docker Deployment

```bash
# 1. Pull the pre-built image
Docker pull ghcr.io/your-username/reddit-search:latest

# 2. Run with mounted database
docker run -p 3000:3000 -v "/path/to/data:/data" ghcr.io/your-username/reddit-search:latest
```

### Production Deployment

#### Frontend (Vercel)
```bash
vercel deploy
```

#### Backend (Self-hosted)
```bash
docker run -d \
  --name reddit-archive \
  -p 8000:8000 \
  -v "/var/lib/reddit-data:/data" \
  ghcr.io/your-username/reddit-search:latest
```

## API Documentation

### Base URL
- Development: `http://localhost:3000/api`
- Production: `https://your-domain.vercel.app/api`

### Endpoints

#### Search Posts
```
GET /api/search?q=keyword&subreddit=askreddit&limit=25&page=1
```

**Query Parameters:**
- `q`: Search query (required)
- `subreddit`: Filter by subreddit (optional)
- `sort`: `relevance`, `score`, `created` (default: `relevance`)
- `limit`: Results per page (max: 100)
- `page`: Page number (default: 1)

#### Get Comments
```
GET /api/posts/{post_id}/comments
```

**Response Format:**
```json
{
  "posts": [
    {
      "id": "abc123",
      "title": "Post title",
      "author": "username",
      "subreddit": "subreddit",
      "score": 1000,
      "num_comments": 50,
      "created_utc": 1609459200,
      "permalink": "/r/subreddit/comments/abc123/title"
    }
  ],
  "total": 1500,
  "page": 1,
  "per_page": 25
}
```

## Screenshots

![Search Interface](screenshots/search-interface.png)
*Full-text search across millions of posts*

![Post Detail](screenshots/post-detail.png)
*View individual posts with comment threads*

![Advanced Filters](screenshots/filters.png)
*Filter by subreddit, date, score, and more*

## Development

### Frontend Stack
- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Radix UI** for accessible components

### Backend Stack
- **FastAPI** for REST endpoints
- **SQLAlchemy** for database models
- **SQLite** with FTS5 for search
- **Pydantic** for data validation

### Project Structure
```
├── src/
│   ├── app/              # Next.js app router
│   ├── components/       # React components
│   └── lib/             # Utilities and types
├── api/
│   ├── routes/          # FastAPI routes
│   ├── models.py        # SQLAlchemy models
│   └── database.py      # Database setup
├── integration/
│   ├── docker-compose.test.yml
│   └── tests/           # Integration tests
├── frontend/cypress/    # E2E tests
└── backend/tests/       # Python tests
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Dataset

The complete Reddit dataset is ~180GB compressed (2020-2024). Users can:
- Download via BitTorrent magnet link
- Get direct S3 pre-signed URL
- Download smaller topic-based subsets

**Download links will be provided via GitHub releases with checksum verification.**

## License

MIT © [Your Name] - see [LICENSE](LICENSE) for details.

## Data Usage

This project is for educational and research purposes. Users must comply with Reddit's [Terms of Service](https://www.redditinc.com/policies/user-agreement) and respect user privacy when using the dataset.