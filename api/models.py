from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship, sessionmaker, declarative_base
from pydantic import BaseModel, Field
from typing import Optional
import datetime

Base = declarative_base()

class Post(Base):
    __tablename__ = 'posts'
    
    id = Column(String, primary_key=True)
    title = Column(Text)
    selftext = Column(Text)
    author = Column(String)
    subreddit = Column(String)
    created_utc = Column(Integer)
    score = Column(Integer)
    num_comments = Column(Integer)
    permalink = Column(String)
    
    comments = relationship("Comment", back_populates="post")

class Comment(Base):
    __tablename__ = 'comments'
    
    id = Column(String, primary_key=True)
    parent_id = Column(String)
    post_id = Column(String, ForeignKey('posts.id'))
    body = Column(Text)
    author = Column(String)
    created_utc = Column(Integer)
    score = Column(Integer)
    
    post = relationship("Post", back_populates="comments")
    replies = relationship("Comment", primaryjoin="Comment.parent_id == Comment.id", foreign_keys="Comment.id", post_update=True)

# Pydantic schemas
class PostResponse(BaseModel):
    id: str
    title: str
    selftext: str
    author: str
    subreddit: str
    created_utc: int 
    score: int
    num_comments: int
    permalink: str
    
    class Config:
        from_attributes = True

class CommentResponse(BaseModel):
    id: str
    parent_id: Optional[str] = None
    post_id: str
    body: str
    author: str
    created_utc: int
    score: int
    
    class Config:
        from_attributes = True

class SearchResponse(BaseModel):
    posts: list[PostResponse]
    total: int
    page: int
    per_page: int = 25