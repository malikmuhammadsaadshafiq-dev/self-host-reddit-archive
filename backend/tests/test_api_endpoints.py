"""Test API endpoints for Reddit Archive backend."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import RedditSubmission


class TestHealthEndpoints:
    """Test health check endpoints."""
    
    def test_health_check(self, client: TestClient):
        """Test health check endpoint returns healthy status."""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data


class TestSearchEndpoints:
    """Test search-related endpoints."""
    
    def test_search_submissions_empty_db(self, client: TestClient):
        """Test search with empty database."""
        response = client.get("/api/search?q=python")
        assert response.status_code == 200
        data = response.json()
        assert data["results"] == []
        assert data["total_count"] == 0
        assert data["query"] == "python"
    
    def test_search_submissions_basic(self, client: TestClient, db: Session, sample_reddit_data):
        """Test basic search functionality."""
        # Add sample data
        for submission in sample_reddit_data:
            db_submission = RedditSubmission(**submission)
            db.add(db_submission)
        db.commit()
        
        response = client.get("/api/search?q=python")
        assert response.status_code == 200
        data = response.json()
        assert len(data["results"]) == 1
        assert data["results"][0]["title"] == "Python vs JavaScript for backend development"
        assert data["total_count"] == 1
    
    def test_search_subreddit_filter(self, client: TestClient, db: Session, sample_reddit_data):
        """Test search with subreddit filter."""
        for submission in sample_reddit_data:
            db_submission = RedditSubmission(**submission)
            db.add(db_submission)
        db.commit()
        
        response = client.get("/api/search?q=learning&subreddit=MachineLearning")
        assert response.status_code == 200
        data = response.json()
        assert len(data["results"]) == 1
        assert data["results"][0]["subreddit"] == "MachineLearning"
    
    def test_search_empty_query(self, client: TestClient):
        """Test search with empty query parameter."""
        response = client.get("/api/search?q=")
        assert response.status_code == 422  # FastAPI validation error
    
    def test_search_pagination(self, client: TestClient, db: Session, sample_reddit_data):
        """Test search pagination."""
        # Add more data to test pagination
        for i, submission in enumerate(sample_reddit_data):
            submission_copy = submission.copy()
            submission_copy["id"] = str(i + 10)
            db_submission = RedditSubmission(**submission_copy)
            db.add(db_submission)
        db.commit()
        
        response = client.get("/api/search?q=the&limit=1&offset=0")
        assert response.status_code == 200
        data = response.json()
        assert len(data["results"]) == 1
        
        response2 = client.get("/api/search?q=the&limit=1&offset=1")
        assert response2.status_code == 200
        data2 = response2.json()
        assert len(data2["results"]) == 1
        assert data["results"][0]["id"] != data2["results"][0]["id"]


class TestSubmissionEndpoints:
    """Test submission-specific endpoints."""
    
    def test_get_submission_not_found(self, client: TestClient):
        """Test getting non-existent submission."""
        response = client.get("/api/submissions/999")
        assert response.status_code == 404
    
    def test_get_submission_success(self, client: TestClient, db: Session, sample_reddit_data):
        """Test getting a specific submission."""
        submission_data = sample_reddit_data[0]
        db_submission = RedditSubmission(**submission_data)
        db.add(db_submission)
        db.commit()
        
        response = client.get(f"/api/submissions/{submission_data['id']}")
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == submission_data["title"]
        assert data["author"] == submission_data["author"]
        assert data["subreddit"] == submission_data["subreddit"]
    
    def test_get_submission_comments_schema(self, client: TestClient, db: Session, sample_reddit_data):
        """Test response schema for submission endpoint."""
        submission_data = sample_reddit_data[0]
        db_submission = RedditSubmission(**submission_data)
        db.add(db_submission)
        db.commit()
        
        response = client.get(f"/api/submissions/{submission_data['id']}")
        assert response.status_code == 200
        data = response.json()
        
        # Validate schema
        required_fields = ["id", "title", "author", "subreddit", "score", "num_comments", "created_utc", "selftext", "permalink"]
        for field in required_fields:
            assert field in data
        
        # Validate data types
        assert isinstance(data["score"], int)
        assert isinstance(data["num_comments"], int)
        assert isinstance(data["created_utc"], int)


class TestStatsEndpoints:
    """Test statistics endpoints."""
    
    def test_get_stats_empty_db(self, client: TestClient):
        """Test stats endpoint with empty database."""
        response = client.get("/api/stats")
        assert response.status_code == 200
        data = response.json()
        assert data["total_submissions"] == 0
        assert data["total_subreddits"] == 0
        assert isinstance(data["top_subreddits"], list)
        assert len(data["top_subreddits"]) == 0
    
    def test_get_stats_with_data(self, client: TestClient, db: Session, sample_reddit_data):
        """Test stats endpoint with data."""
        for submission in sample_reddit_data:
            db_submission = RedditSubmission(**submission)
            db.add(db_submission)
        db.commit()
        
        response = client.get("/api/stats")
        assert response.status_code == 200
        data = response.json()
        assert data["total_submissions"] == 3
        assert data["total_subreddits"] == 3
        assert len(data["top_subreddits"]) == 3
        
        # Validate top subreddits are sorted by count
        subreddits = data["top_subreddits"]
        counts = [s["count"] for s in subreddits]
        assert counts == sorted(counts, reverse=True)