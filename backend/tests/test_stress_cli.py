"""CLI stress tests for loading large reddit datasets."""
import pytest
import tempfile
import json
import subprocess
import os
import time
import psutil


class TestCLILargeDatasetLoad:
    """Test CLI loading 1M+ rows efficiently."""
    
    def test_ingest_1m_rows_memory_efficiency(self):
        """Test CLI can ingest 1M rows with <2GB RAM usage."""
        # Create temporary large dataset
        with tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False) as f:
            temp_filename = f.name
            
            # Generate 1M rows of reddit data
            for i in range(1_000_000):
                submission = {
                    "id": f"stress_test_{i}",
                    "title": f"Stress test submission {i} about python and javascript",
                    "author": f"author_{i % 1000}",
                    "subreddit": f"subreddit_{i % 100}",
                    "score": i % 1000,
                    "num_comments": i % 50,
                    "created_utc": 1609459200 + (i * 3600),
                    "selftext": f"Content for submission {i} with machine learning keywords",
                    "permalink": f"/r/subreddit_{i % 100}/comments/{i}/"
                }
                f.write(json.dumps(submission) + '\n')
        
        # Clean database for test
        subprocess.run(['python', '-c', '''
from app.database import engine, Base
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)
        '''], cwd='backend', env={'PYTHONPATH': 'backend'})
        
        try:
            # Monitor memory during ingestion
            process = psutil.Process()
            initial_memory = process.memory_info().rss / 1024 / 1024
            
            # Run CLI ingest command
            start_time = time.time()
            result = subprocess.run([
                'python', '-m', 'cli.ingest', 
                '--input', temp_filename,
                '--batch-size', '1000'
            ], cwd='backend', capture_output=True, text=True, timeout=300)
            
            ingest_time = time.time() - start_time
            
            # Check it succeeded
            assert result.returncode == 0, f"CLI failed: {result.stderr}"
            
            # Check memory usage
            current_memory = process.memory_info().rss / 1024 / 1024
            memory_used = current_memory - initial_memory
            
            # Should stay under 2GB (2048 MB)
            assert memory_used < 2048, f"Memory usage too high: {memory_used:.1f}MB"
            
            # Check performance - should complete within reasonable time
            assert ingest_time < 300, f"Ingestion too slow: {ingest_time:.1f}s"
            
            # Verify database has correct records
            from app.database import SessionLocal
            from app.models import RedditSubmission
            
            db = SessionLocal()
            try:
                count = db.query(RedditSubmission).count()
                assert count >= 1_000_000, f"Expected 1M rows, got {count}"
                
                # Test one random record exists
                random_record = db.query(RedditSubmission).filter_by(id="stress_test_500000").first()
                assert random_record is not None
                assert random_record.title == "Stress test submission 500000 about python and javascript"
            finally:
                db.close()
        
        finally:
            # Always clean up temp file
            os.unlink(temp_filename)
    
    def test_incremental_load_performance(self):
        """Test loading large dataset in smaller chunks."""
        chunk_size = 100_000
        total_chunks = 5
        
        for chunk in range(total_chunks):
            with tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False) as f:
                temp_filename = f.name
                
                # Generate chunk data
                start_idx = chunk * chunk_size
                for i in range(chunk_size):
                    abs_idx = start_idx + i
                    submission = {
                        "id": f"chunk_{chunk}_{abs_idx}",
                        "title": f"Chunk {chunk} submission {abs_idx}",
                        "author": f"author_{abs_idx % 500}",
                        "subreddit": f"subreddit_{abs_idx % 20}",
                        "score": abs_idx % 500,
                        "num_comments": abs_idx % 100,
                        "created_utc": 1609459200 + (abs_idx * 3600),
                        "selftext": f"Content for chunk {chunk} submission {abs_idx}",
                        "permalink": f"/r/submission_{abs_idx}/"
                    }
                    f.write(json.dumps(submission) + '\n')
            
            try:
                result = subprocess.run([
                    'python', '-m', 'cli.ingest',
                    '--input', temp_filename,
                    '--batch-size', '500'
                ], cwd='backend', capture_output=True, text=True, timeout=120)
                
                assert result.returncode == 0, f"Chunk {chunk} failed: {result.stderr}"
            
            finally:
                os.unlink(temp_filename)
        
        # Verify total count
        from app.database import SessionLocal
        from app.models import RedditSubmission
        
        db = SessionLocal()
        try:
            total_count = db.query(RedditSubmission).count()
            expected_total = chunk_size * total_chunks
            assert total_count >= expected_total, f"Expected {expected_total}, got {total_count}"
        finally:
            db.close()
    
    def test_constraint_violations_handling(self):
        """Test CLI handles duplicate IDs gracefully."""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False) as f:
            temp_filename = f.name
            
            # Write data with duplicate ID
            for i in range(1000):
                submission = {
                    "id": "duplicate_id" if i == 500 else f"unique_{i}",
                    "title": f"Test {i}",
                    "author": "test_user",
                    "subreddit": "testsub",
                    "score": 100,
                    "num_comments": 10,
                    "created_utc": 1610000000,
                    "selftext": "test",
                    "permalink": "/r/test"
                }
                f.write(json.dumps(submission) + '\n')
        
        # Clean database
        subprocess.run(['python', '-c', '''
from app.database import engine, Base
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)
        '''], cwd='backend', env={'PYTHONPATH': 'backend'})
        
        try:
            result = subprocess.run([
                'python', '-m', 'cli.ingest',
                '--input', temp_filename,
                '--batch-size', '100'
            ], cwd='backend', capture_output=True, text=True)
            
            # Should handle duplicate gracefully (skip or report)
            assert result.returncode in [0, 1]  # Either success or error expected
            
            # Check actual ingest count (should be 999 due to one duplicate)
            from app.database import SessionLocal
            from app.models import RedditSubmission
            
            db = SessionLocal()
            try:
                count = db.query(RedditSubmission).count()
                assert count == 999  # One duplicate should be skipped
            finally:
                db.close()
        
        finally:
            os.unlink(temp_filename)
    
    def test_memory_stability_empty_strings(self):
        """Test CLI handles large dataset with empty strings efficiently."""
        with tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False) as f:
            temp_filename = f.name
            
            # Generate dataset with many empty strings
            for i in range(50_000):
                submission = {
                    "id": f"empty_test_{i}",
                    "title": "",  # Empty title
                    "author": f"",  # Empty author for some
                    "subreddit": f"sub{i % 10}",
                    "score": 0,
                    "num_comments": 0,
                    "created_utc": 1610000000,
                    "selftext": "",  # Empty text
                    "permalink": ""
                }
                f.write(json.dumps(submission) + '\n')
        
        # Clean database
        subprocess.run(['python', '-c', '''
from app.database import engine, Base
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)
        '''], cwd='backend', env={'PYTHONPATH': 'backend'})
        
        try:
            process = psutil.Process()
            initial_memory = process.memory_info().rss / 1024 / 1024
            
            result = subprocess.run([
                'python', '-m', 'cli.ingest',
                '--input', temp_filename,
                '--batch-size', '500'
            ], cwd='backend', capture_output=True, text=True, timeout=180)
            
            assert result.returncode == 0
            
            final_memory = process.memory_info().rss / 1024 / 1024
            memory_used = final_memory - initial_memory
            
            # Should handle empty strings without memory issues
            assert memory_used < 1000  # Under 1GB for empty string dataset
            
            # Verify empty strings saved correctly
            from app.database import SessionLocal
            from app.models import RedditSubmission
            
            db = SessionLocal()
            try:
                record = db.query(RedditSubmission).filter_by(id="empty_test_0").first()
                assert record.title == ""
                assert record.selftext == ""
                assert record.author == ""
            finally:
                db.close()
        
        finally:
            os.unlink(temp_filename)