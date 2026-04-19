from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os

# Use absolute path db file location
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:////data/s3-reduced.db")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()