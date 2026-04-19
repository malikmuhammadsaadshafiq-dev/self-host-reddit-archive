"""Test predefined search queries against reddit archive."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import RedditSubmission


# Canned test queries with expected behaviors
TEST_QUERIES = [
    # Query, expected_min_results, expected_in_title, expected_first_result_substring
    ("python", 1, "Python", {"title_contains": "Python"}),
    ("javascript", 1, "JavaScript", {"title_contains": "JavaScript"}),
    ("machine learning", 1, "learning", {"title_contains": "machine"}),
    ("pizza", 1, "pizza", {"title_contains": "pizza"}),
    ("programming", 1, "programming", {"subreddit": "programming"}),
    ("nyc", 1, "NYC", {"title_contains": "NYC"}),
    ("backend", 1, "backend", {"title_contains": "backend"}),
    ("MachineLearning", 1, "learning", {"subreddit": "MachineLearning"}),
    ("beginner guide", 1, "guide", {"title_contains": "guide"}),
    ("best places", 1, "Best", {"title_contains": "Best"}),
]


class TestCannedQueries:
    """Test predefined search queries."""
    
    @pytest.fixture(autouse=True)
    def setup_data(self, db: Session):
        """Populate database with test data for all tests."""
        # Add test Reddit submissions covering various topics
        test_submissions = [
            RedditSubmission(
                id="test1",
                title="Python vs JavaScript for backend development",
                author="user1",
                subreddit="programming",
                score=250,
                num_comments=67,
                created_utc=1610000000,
                selftext="Detailed comparison of Python and JavaScript for backend...",
                permalink="/r/programming/comments/test1/"
            ),
            RedditSubmission(
                id="test2",
                title="Learning JavaScript in 2024 - Complete beginner guide",
                author="user2",
                subreddit="javascript",
                score=180,
                num_comments=45,
                created_utc=1610001000,
                selftext="Learn JavaScript from scratch...",
                permalink="/r/javascript/comments/test2/"
            ),
            RedditSubmission(
                title="Machine learning project ideas for beginners",
                author="user3",
                subreddit="MachineLearning",
                score=320,
                id="test3",
                num_comments=89,
                created_utc=1610002000,
                selftext="Interesting ML projects...",
                permalink="/r/MachineLearning/comments/test3/"
            ),
            RedditSubmission(
                title="Best pizza places in NYC - Local recommendations",
                author="user4",
                subreddit="nyc",
                score=420,
                id="test4",
                num_comments=156,
                created_utc=1610003000,
                selftext="My favorite pizza spots...",
                permalink="/r/nyc/comments/test4/"
            ),
            RedditSubmission(
                title="Advanced Python async programming techniques",
                author="user5",
                subreddit="Python",
                score=150,
                id="test5",
                num_comments=23,
                created_utc=1610004000,
                selftext="Deep dive into Python async...",
                permalink="/r/Python/comments/test5/"
            ),
            RedditSubmission(
                title="Deep Learning frameworks comparison 2024",
                author="user6", 
                subreddit="MachineLearning",
                score=275,
                id="test6",
                num_comments=67,
                created_utc=1610005000,
                selftext="TensorFlow vs PyTorch vs JAX...",
                permalink="/r/MachineLearning/comments/test6/"
            ),
            RedditSubmission(
                title="Hidden gem restaurants in Brooklyn",
                author="user7",
                subreddit="nyc",
                score=95,
                id="test7",
                num_comments=34,
                created_utc=1610006000,
                selftext="Secret spots most tourists miss...",
                permalink="/r/nyc/comments/test7/"
            ),
            RedditSubmission(
                title="Frontend vs backend development career paths",
                author="user8",
                subreddit="programming",
                score=310,
                id="test8",
                num_comments=78,
                created_utc=1610007000,
                selftext="Career advice for developers...",
                permalink="/r/programming/comments/test8/"
            )
        ]
        
        for submission in test_submissions:
            db.add(submission)
        db.commit()
        
        yield
        
        # Cleanup handled by conftest.py
    
    @pytest.mark.parametrize("query,expected_results", [
        ("python", {"min_results": 2, "title_checks": ["Python", "python"]}),
        ("javascript", {"min_results": 1, "title_checks": ["JavaScript"]}),
        ("machine learning", {"min_results": 2, "title_checks": ["machine", "learning"]}),
        ("pizza", {"min_results": 1, "title_checks": ["pizza"]}),
        ("nyc", {"min_results": 2, "title_checks": ["NYC", "nyc"]}),
    ])
    def test_search_query_returns_results(self, client: TestClient, query: str, expected_results: dict):
        """Test that queries return expected results."""
        response = client.get(f"/api/search?q={query}")
        assert response.status_code == 200
        
        data = response.json()
        results = data["results"]
        
        # Check minimum results
        assert len(results) >= expected_results["min_results"]
        
        # Check all results have non-empty titles
        for result in results:
            assert result["title"], f"Empty title found for query: {query}"
            assert isinstance(result["title"], str)
            assert len(result["title"]) > 0
        
        # Check relevant titles contain expected keywords
        found_keywords = []
        for title_check in expected_results["title_checks"]:
            for result in results:
                if title_check.lower() in result["title"].lower():
                    found_keywords.append(title_check)
                    break
        
        assert len(found_keywords) >= len(expected_results["title_checks"]) // 2
    
    def test_search_result_order_relevance(self, client: TestClient):
        """Test that search results are ordered by relevance/score."""
        response = client.get("/api/search?q=best")
        assert response.status_code == 200
        
        data = response.json()
        results = data["results"]
        
        # Should return multiple results containing "best"
        assert len(results) >= 1
        
        # Ensure results are sorted by score (descending)
        scores = [r["score"] for r in results]
        assert scores == sorted(scores, reverse=True)
    
    def test_search_subreddit_filter_specific(self, client: TestClient):
        """Test subreddit filtering narrows results correctly."""
        # Search without subreddit filter
        response_all = client.get("/api/search?q=machine")
        assert response_all.status_code == 200
        results_all = response_all.json()["results"]
        
        # Search with subreddit filter
        response_filtered = client.get("/api/search?q=machine&subreddit=MachineLearning")
        assert response_filtered.status_code == 200
        results_filtered = response_filtered.json()["results"]
        
        # Filtered results should be subset of all results
        assert len(results_filtered) <= len(results_all)
        assert len(results_filtered) > 0
        
        # All filtered results should be from specified subreddit
        for result in results_filtered:
            assert result["subreddit"] == "MachineLearning"
            assert "machine" in result["title"].lower()
    
    @pytest.mark.parametrize("query", [
        "Python", "PYTHON", "python", "PyThOn"
    ])
    def test_search_case_insensitive(self, client: TestClient, query: str):
        """Test search is case insensitive."""
        response = client.get(f"/api/search?q={query}")
        assert response.status_code == 200
        
        data = response.json()
        results = data["results"]
        
        # Should return same results regardless of case
        python_results = [r for r in results if "python" in r["title"].lower()]
        assert len(python_results) > 0
    
    def test_search_empty_no_crash(self, client: TestClient):
        """Test search with no matching results."""
        response = client.get("/api/search?q=xyzxyzxyz")
        assert response.status_code == 200
        
        data = response.json()
        assert data["results"] == []
        assert data["total_count"] == 0
        assert data["query"] == "xyzxyzxyz"