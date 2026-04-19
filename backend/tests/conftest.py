"""Test configuration for Reddit Archive backend."""
import pytest
from typing import Generator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db

# Use in-memory SQLite for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override database dependency for testing."""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


@pytest.fixture(scope="function")
def db() -> Generator:
    """Create a fresh database for each test."""
    Base.metadata.create_all(bind=engine)
    yield TestingSessionLocal()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db) -> Generator:
    """Create a test client with fresh database."""
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_reddit_data():
    """Sample Reddit data for testing."""
    return [
        {
            "id": "1",
            "title": "Python vs JavaScript for backend development",
            "author": "dev_user",
            "subreddit": "programming",
            "score": 150,
            "num_comments": 45,
            "created_utc": 1609459200,
            "selftext": "Discussion about backend technologies",
            "permalink": "/r/programming/comments/1/"
        },
        {
            "id": "2", 
            "title": "Best pizza places in NYC",
            "author": "foodie123",
            "subreddit": "nyc",
            "score": 200,
            "num_comments": 89,
            "created_utc": 1609462800,
            "selftext": "Looking for authentic pizza recommendations",
            "permalink": "/r/nyc/comments/2/"
        },
        {
            "id": "3",
            "title": "Introduction to machine learning",
            "author": "ml_expert",
            "subreddit": "MachineLearning",
            "score": 350,
            "num_comments": 120,
            "created_utc": 1609470000,
            "selftext": "Comprehensive guide for beginners",
            "permalink": "/r/MachineLearning/comments/3/"
        }
    ]