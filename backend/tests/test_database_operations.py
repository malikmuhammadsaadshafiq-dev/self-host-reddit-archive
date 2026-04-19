"""Test database operations and edge cases."""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, DataError

from app.models import RedditSubmission
from app.database import engine, Base


class TestDatabaseConstraints:
    """Test database constraints and validation."""
    
    def test_unique_id_constraint(self, db: Session):
        """Test that submission IDs must be unique."""
        submission1 = RedditSubmission(
            id="test123",
            title="Test title 1",
            author="author1",
            subreddit="testsub",
            score=100,
            num_comments=5,
            created_utc=1610000000,
            selftext="test content",
            permalink="/r/test/123"
        )
        
        submission2 = RedditSubmission(
            id="test123",  # Same ID
            title="Test title 2", 
            author="author2",
            subreddit="testsub2",
            score=200,
            num_comments=10,
            created_utc=1610001000,
            selftext="test content 2",
            permalink="/r/test2/123"
        )
        
        db.add(submission1)
        db.commit()
        
        db.add(submission2)
        with pytest.raises(IntegrityError):
            db.commit()
    
    def test_required_fields(self, db: Session):
        """Test required fields are enforced."""
        submission = RedditSubmission()  # Missing required fields
        db.add(submission)
        with pytest.raises(IntegrityError):
            db.commit()
    
    def test_empty_string_not_null(self, db: Session):
        """Test empty string is allowed for non-null fields."""
        submission = RedditSubmission(
            id="empty_test",
            title="",  # Empty title
            author="author",
            subreddit="testsub",
            score=0,
            num_comments=0,
            created_utc=1610000000,
            selftext="",
            permalink=""
        )
        
        db.add(submission)
        db.commit()
        
        retrieved = db.query(RedditSubmission).filter_by(id="empty_test").first()
        assert retrieved.title == ""
        assert retrieved.selftext == ""


class TestLargeScaleOperations:
    """Test operations with large datasets."""
    
    def test_insert_1000_submissions(self, db: Session):
        """Test inserting 1000 submissions efficiently."""
        submissions = []
        for i in range(1000):
            submission = RedditSubmission(
                id=f"bulk_test_{i}",
                title=f"Test submission {i}",
                author=f"author_{i % 50}",  # Multiple authors
                subreddit=f"subreddit_{i % 10}",  # Multiple subreddits
                score=i * 2,
                num_comments=i % 50,
                created_utc=1610000000 + i,
                selftext=f"Content for submission {i}",
                permalink=f"/r/test/{i}"
            )
            submissions.append(submission)
        
        db.add_all(submissions)
        db.commit()
        
        # Verify insert
        count = db.query(RedditSubmission).count()
        assert count >= 1000
    
    def test_memory_usage_benchmark(self, db: Session):
        """Test memory usage stays within limits during operations."""
        import psutil
        import os
        
        process = psutil.Process(os.getpid())
        initial_memory = process.memory_info().rss / 1024 / 1024  # MB
        
        # Insert 10,000 small submissions
        large_batch = []
        for i in range(10000):
            submission = RedditSubmission(
                id=f"memory_test_{i}",
                title=f"Title {i}",
                author=f"user_{i % 100}",
                subreddit=f"sub_{i % 20}",
                score=i,
                num_comments=1,
                created_utc=1610000000,
                selftext=f"Short text {i}",
                permalink="/r/test"
            )
            large_batch.append(submission)
        
        db.add_all(large_batch)
        db.commit()
        
        final_memory = process.memory_info().rss / 1024 / 1024  # MB
        memory_increase = final_memory - initial_memory
        
        # Ensure memory increase is reasonable (< 500MB for 10k records)
        assert memory_increase < 500, f"Memory increase too high: {memory_increase}MB"
    
    def test_query_performance_large_dataset(self, client: TestClient, db: Session):
        """Test query performance with large dataset."""
        # Setup: insert many submissions
        for i in range(10000):
            submission = RedditSubmission(
                id=f"perf_test_{i}",
                title=f"Performance test {i} - {'python' if i % 100 == 0 else 'random'}",
                author=f"author_{i % 500}",
                subreddit=f"subreddit_{i % 50}",
                score=100 + (i % 1000),
                num_comments=i % 100,
                created_utc=1610000000 + i,
                selftext=f"Content {i}",
                permalink="/r/test"
            )
            db.add(submission)
        
        db.commit()
        
        # Test performance with terms that have many matches
        import time
        
        start_time = time.time()
        response = client.get("/api/search?q=python&limit=50")
        query_time = time.time() - start_time
        
        assert response.status_code == 200
        assert query_time < 2.0  # Should complete within 2 seconds
        
        data = response.json()
        assert len(data["results"]) <= 50
    
    def test_subreddit_distribution_query(self, db: Session):
        """Test subreddit counting queries."""
        # Insert varied subreddit distribution
        subreddit_counts = {"python": 500, "javascript": 300, "MachineLearning": 200}
        counter = 0
        
        for subreddit, count in subreddit_counts.items():
            for i in range(count):
                submission = RedditSubmission(
                    id=f"subdist_{subreddit}_{i}",
                    title=f"Title in {subreddit}",
                    author=f"author_{counter}",
                    subreddit=subreddit,
                    score=100,
                    num_comments=10,
                    created_utc=1610000000,
                    selftext=f"Content from {subreddit}",
                    permalink="/r/test"
                )
                db.add(submission)
                counter += 1
        
        db.commit()
        
        # Test subreddit counts
        from sqlalchemy import func
        
        counts = db.query(
            RedditSubmission.subreddit,
            func.count(RedditSubmission.id).label('count')
        ).group_by(RedditSubmission.subreddit).all()
        
        count_dict = {sub: cnt for sub, cnt in counts}
        
        # Should have correct counts for each subreddit
        for subreddit, expected in subreddit_counts.items():
            assert count_dict.get(subreddit, 0) >= expected


class TestDataIntegrity:
    """Test data integrity and validation."""
    
    def test_score_bounds(self, db: Session):
        """Test score field constraints and bounds."""
        # Test negative scores (allowed on Reddit)
        submission = RedditSubmission(
            id="negative_score",
            title="Controversial post",
            author="user123",
            subreddit="controversial",
            score=-5,
            num_comments=10,
            created_utc=1610000000,
            selftext="This gets downvoted",
            permalink="/r/test"
        )
        
        db.add(submission)
        db.commit()
        
        retrieved = db.query(RedditSubmission).filter_by(id="negative_score").first()
        assert retrieved.score == -5
    
    def test_num_comments_bounds(self, db: Session):
        """Test num_comments field constraints."""
        # Test zero comments
        submission = RedditSubmission(
            id="zero_comments",
            title="No comments",
            author="user123",
            subreddit="testsub",
            score=1,
            num_comments=0,
            created_utc=1610000000,
            selftext="No one comments",
            permalink="/r/test"
        )
        
        db.add(submission)
        db.commit()
        
        retrieved = db.query(RedditSubmission).filter_by(id="zero_comments").first()
        assert retrieved.num_comments == 0
    
    def test_created_utc_validation(self, db: Session):
        """Test created_utc timestamp validation."""
        # Test future timestamp
        future_timestamp = 2_000_000_000  # Year 2033
        submission = RedditSubmission(
            id="future_post",
            title="Future reddit post",
            author="time_traveler",
            subreddit="testsub",
            score=1,
            num_comments=1,
            created_utc=future_timestamp,
            selftext="Posted from the future",
            permalink="/r/test"
        )
        
        db.add(submission)
        db.commit()
        
        retrieved = db.query(RedditSubmission).filter_by(id="future_post").first()
        assert retrieved.created_utc == future_timestamp