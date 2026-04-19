from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from ..models import Post, PostResponse, SearchResponse
from ..database import get_db
from typing import Optional, List
from sqlalchemy import text
import time

router = APIRouter(prefix="/search", tags=["search"])

@router.get("", response_model=SearchResponse)
def search_posts(
    q: Optional[str] = Query(None, description="Search query"),
    subreddits: Optional[str] = Query(None, description="Comma-separated subreddit filter"),
    after: Optional[int] = Query(None, description="Unix timestamp for after date"),
    before: Optional[int] = Query(None, description="Unix timestamp for before date"),
    min_score: Optional[int] = Query(None, description="Minimum score"),
    sort: Optional[str] = Query("relevance", regex="^(relevance|score|created)$"),
    page: int = Query(1, ge=1),
    db: Session = Depends(get_db)
):
    start_time = time.time()
    per_page = 25
    offset = (page - 1) * per_page
    
    # Build the base query
    if q:
        # Use SQLite FTS5 virtual table for full-text search
        # Note: This requires posts to be indexed with FTS5
        query = f"""
        SELECT id, title, selftext, author, subreddit, created_utc, 
               score, num_comments, permalink, rank
        FROM posts 
        WHERE posts MATCH '{q}' ESCAPE '\'
        """
    else:
        query = """
        SELECT id, title, selftext, author, subreddit, created_utc, 
               score, num_comments, permalink, 1.0 as rank
        FROM posts
        WHERE 1=1
        """
    
    # Add filters
    params = []
    
    if subreddits:
        subreddit_list = [s.strip() for s in subreddits.split(',')]
        query += f" AND subreddit IN ({','.join(['?']*len(subreddit_list))})"
        params.extend(subreddit_list)
    
    if after:
        query += " AND created_utc >= ?"
        params.append(after)
    
    if before:
        query += " AND created_utc <= ?"
        params.append(before)
        
    if min_score:
        query += " AND score >= ?"
        params.append(min_score)
    
    # Add sorting
    if sort == "relevance":
        query += " ORDER BY rank DESC, score DESC"
    elif sort == "score":
        query += " ORDER BY score DESC, created_utc DESC"
    elif sort == "created":
        query += " ORDER BY created_utc DESC"
    
    # Add pagination
    query += " LIMIT ? OFFSET ?"
    params.extend([per_page, offset])
    
    try:
        # Execute the search query
        from sqlalchemy import text
        result = db.execute(text(query), params)
        posts = []
        
        for row in result:
            posts.append(PostResponse(
                id=row[0],
                title=row[1],
                selftext=row[2],
                author=row[3],
                subreddit=row[4],
                created_utc=row[5],
                score=row[6],
                num_comments=row[7],
                permalink=row[8]
            ))
        
        # Get total count for pagination
        count_query = query.replace(
            "SELECT id, title, selftext, author, subreddit, created_utc, score, num_comments, permalink, rank",
            "SELECT COUNT(*)"
        ).split(" LIMIT")[0]
        total_result = db.execute(text(count_query), params[:-2])
        total = total_result.scalar()
        
        # Ensure SLA < 1s for 95th percentile
        elapsed = time.time() - start_time
        if elapsed > 1.0:
            print(f"Warning: Query took {elapsed:.2f}s (SLA target: 1s)")
        
        return SearchResponse(
            posts=posts,
            total=total,
            page=page,
            per_page=per_page
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search query failed: {str(e)}")

@router.get("/health")
def health_check():
    """Health check endpoint for uptime monitoring"""
    return {"status": "ok", "service": "reddit-archive-search"}