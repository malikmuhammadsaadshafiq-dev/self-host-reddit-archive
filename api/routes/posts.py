from fastapi import APIRouter, Depends, Path, HTTPException
from sqlalchemy.orm import Session
from ..models import Post, PostResponse, Comment, CommentResponse
from ..database import get_db

router = APIRouter(prefix="/posts", tags=["posts"])

@router.get("/{post_id}", response_model=PostResponse)
def get_post(
    post_id: str = Path(..., description="Reddit post ID"),
    db: Session = Depends(get_db)
):
    """Get a specific post by ID"""
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    return PostResponse.from_orm(post)

@router.get("/{post_id}/comments", response_model=list[CommentResponse])
def get_post_comments(
    post_id: str = Path(..., description="Reddit post ID"),
    limit: int = 10,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Get comments for a specific post"""
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    comments = db.query(Comment).filter(Comment.post_id == post_id)\
        .order_by(Comment.score.desc())\
        .offset(offset).limit(limit).all()
    
    return [CommentResponse.from_orm(c) for c in comments]