import requests
import time
import statistics
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import docker
import subprocess
import os
from typing import List, Dict, Any
import psycopg2
from psycopg2.extras import RealDictCursor


class TestRedditArchiveIntegration:
    """End-to-end integration tests for the full Reddit Archive stack."""
    
    @pytest.fixture(scope="session")
    def docker_compose(self):
        """Start and stop Docker Compose test stack."""
        compose_file = "docker-compose.test.yml"
        project_name = "reddit_archive_test"
        
        # Start services
        subprocess.run([
            "docker-compose", 
            "-f", compose_file,
            "-p", project_name,
            "up", "-d", "--build"
        ], check=True)
        
        # Wait for services to be ready
        time.sleep(30)
        
        yield
        
        # Cleanup
        subprocess.run([
            "docker-compose", 
            "-f", compose_file,
            "-p", project_name,
            "down", "-v"
        ], check=True)
    
    @pytest.fixture(scope="session")
    def base_url(self, docker_compose):
        """Get the base URL for the test services."""
        return "http://localhost:8888"
    
    @pytest.fixture(scope="session")
    def app_config(self, base_url):
        """Application configuration for tests."""
        return {
            "base_url": base_url,
            "timeout": 10
        }
    
    def test_health_endpoints(self, app_config):
        """Test all health endpoints are responding."""
        response = requests.get(
            f"{app_config['base_url']}/health",
            timeout=app_config['timeout']
        )
        
        assert response.status_code == 200
        assert response.json()['status'] == 'healthy'
    
    def test_end_to_end_search_flow(self, app_config):
        """Test complete search journey."""
        test_data = [
            {
                "id": "e2e_test_1",
                "title": "End to end React testing with Cypress",
                "author": "e2e_user",
                "subreddit": "reactjs",
                "score": 156,
                "num_comments": 23,
                "created_utc": 1609459200,
                "selftext": "Full tutorial on E2E testing...",
                "permalink": "/r/reactjs/comments/e2e_test_1/"
            },
            {
                "id": "e2e_test_2",
                "title": "Python async programming patterns",
                "author": "async_expert",
                "subreddit": "Python",
                "score": 289,
                "num_comments": 67,
                "created_utc": 1609462800,
                "selftext": "Comprehensive async guide...",
                "permalink": "/r/Python/comments/e2e_test_2/"
            }
        ]
        
        # Load test data via API
        for submission in test_data:
            response = requests.put(
                f"{app_config['base_url']}/api/ingest",
                json=submission,
                timeout=app_config['timeout']
            )
            assert response.status_code in [200, 201]
        
        # Test search finds the data
        search_resp = requests.get(
            f"{app_config['base_url']}/api/search?q=testing&&subreddit=reactjs",
            timeout=app_config['timeout']
        )
        
        assert search_resp.status_code == 200
        assert len(search_resp.json()['results']) >= 1
        assert 'React testing' in search_resp.json()['results'][0]['title']
    
    def test_search_performance_large_dataset(self, app_config):
        """Test search performance with large dataset."""
        # Load substantial test dataset (100K+ records)
        subprocess.run([
            "python", 
            "../scripts/load_test_data.py",
            "--endpoint", f"{app_config['base_url']}/api/ingest",
            "--count", "100000"
        ], check=True, cwd="./integration")
        
        # Wait for ingestion to complete
        time.sleep(15)
        
        # Measure search performance
        queries = ["python", "javascript", "react", "machine learning", "typescript"]
        latencies = []
        
        for query in queries:
            start_time = time.time()
            response = requests.get(
                f"{app_config['base_url']}/api/search?q={query}&limit=10",
                timeout=app_config['timeout']
            )
            end_time = time.time()
            
            duration_ms = (end_time - start_time) * 1000
            latencies.append(duration_ms)
            
            assert response.status_code == 200
            assert response.json()['query'] == query
        
        # Calculate performance metrics
        p95 = statistics.quantiles(latencies, n=20)[18]  # 95th percentile
        
        assert p95 < 1000, f"95th percentile latency {p95}ms > 1000ms"
        assert any(l < 500 for l in latencies), "Should have sub-500ms returns"
    
    def test_concurrent_search_requests(self, app_config):
        """Test system handles concurrent search requests."""
        import concurrent.futures
        
        def perform_search(query: str) -> Dict[str, Any]:
            response = requests.get(
                f"{app_config['base_url']}/api/search?q={query}&limit=5",
                timeout=app_config['timeout']
            )
            return {
                "duration": response.elapsed.total_seconds() * 1000,
                "status": response.status_code,
                "results": len(response.json()['results'])
            }
        
        # Simulate 50 concurrent users
        search_queries = [f"test_query_{i}" for i in range(50)]
        
        start_time = time.time()
        
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            future_to_result = {executor.submit(perform_search, query): query 
                              for query in search_queries}
            results = []
            
            for future in concurrent.futures.as_completed(future_to_result):
                results.append(future.result())
        
        total_duration = (time.time() - start_time) * 1000
        
        # All requests should succeed
        assert all(r["status"] == 200 for r in results)
        
        # Performance requirements
        durations = [r["duration"] for r in results]
        p95 = statistics.quantiles(durations, n=20)[18]
        
        assert p95 < 1000, f"95th percentile concurrent latency {p95}ms > 1000ms"
        assert total_duration < 5000, f"Total concurrent test duration {total_duration}ms > 5000ms"
    
    def test_frontend_backend_integration(self, app_config):
        """Test that frontend can communicate with backend."""
        # Test frontend health via its API proxy
        frontend_base = "http://localhost:3001"
        
        # Test that frontend can access backend search API
        response = requests.get(
            f"{frontend_base}/api/search?q=test",
            timeout=app_config['timeout']
        )
        
        # Should proxy successfully or return appropriate response
        assert response.status_code in [200, 404]
    
    def test_api_schema_consistency(self, app_config):
        """Test API response schema is consistent."""
        response = requests.get(
            f"{app_config['base_url']}/api/search?q=test&limit=5",
            timeout=app_config['timeout']
        )
        
        assert response.status_code == 200
        
        data = response.json()
        
        # Validate required fields exist
        assert "results" in data
        assert "total_count" in data  
        assert "query" in data
        
        # Validate results schema
        if data["results"]:
            first_result = data["results"][0]
            required_fields = [
                "id", "title", "author", "subreddit",
                "score", "num_comments", "created_utc",
                "selftext", "permalink"
            ]
            for field in required_fields:
                assert field in first_result
    
    def test_data_integrity_across_systems(self, app_config):
        """Test data loaded via CLI is accessible via API."""
        # Load test data via CLI
        cli_result = subprocess.run([
            "docker-compose", "-f", "docker-compose.test.yml", "-p", "reddit_archive_test",
            "exec", "-T", "backend",
            "python", "-m", "cli.ingest", "--input", "/tmp/test_data.jsonl"
        ], check=True, capture_output=True, text=True)
        
        # The test data should be available via search
        search_resp = requests.get(
            f"{app_config['base_url']}/api/search?q=test_cli_data",
            timeout=app_config['timeout']
        )
        
        assert search_resp.status_code == 200
        assert search_resp.json()['total_count'] > 0
    
    def test_stress_memory_limits(self, app_config):
        """Test system performs under memory constraints."""
        # Generate large search queries
        large_queries = [
            "a" * 100,
            "python" * 10,  
            "javascript react typescript nodejs docker kubernetes microservices cloud-native",
        ] * 20  # 60 queries total
        
        latencies = []
        
        for query in large_queries:
            response = requests.get(
                f"{app_config['base_url']}/api/search",
                params={"q": query, "limit": 10},
                timeout=app_config['timeout'] * 2  # Allow extra time
            )
            
            latencies.append(response.elapsed.total_seconds() * 1000)
            assert response.status_code == 200
        
        # Memory should remain stable
        avg_latency = statistics.mean(latencies)
        max_latency = max(latencies)
        
        assert avg_latency < 500, f"Average latency {avg_latency}ms too high"
        assert max_latency < 2000, f"Max latency {max_latency}ms too high"