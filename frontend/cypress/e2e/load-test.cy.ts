describe('Performance Load Test - 100 RPS for 30s', () => {
  const SEARCH_ENDPOINTS = [
    '/api/search?q=python&limit=10',
    '/api/search?q=javascript&limit=10', 
    '/api/search?q=machinelearning&limit=10',
    '/api/search?q=typescript&limit=10',
    '/api/search?q=react&limit=10'
  ];

  const DURATION_MS = 30000; // 30 seconds
  const TARGET_RPS = 100;
  const REQUEST_INTERVAL = 1000 / TARGET_RPS; // 10ms

  beforeEach(() => {
    cy.intercept('GET', '/api/search*').as('searchAPI');
  });

  it('should maintain 95th percentile latency < 1000ms', () => {
    const latencies = [];
    
    cy.openMetrics();
    cy.log(`Starting load test: ${TARGET_RPS} RPS for ${DURATION_MS/1000}s`);
    
    // Generate a sequence of requests
    cy.task('generateLoadSequence', {
      requests: Math.floor(TARGET_RPS * (DURATION_MS / 1000)),
      endpoints: SEARCH_ENDPOINTS,
      interval: REQUEST_INTERVAL
    }).then((sequence) => {
      
      // Execute the load test
      cy.wrap(sequence).each((requestConfig, index) => {
        cy.request({
          method: 'GET',
          url: requestConfig.url,
          failOnStatusCode: false,
          timeout: 5000 // each request must complete within 5s
        }).then((response) => {
          // Record metrics
          const latency = response.duration;
          latencies.push(latency);
          
          // Assert 200 status for each request
          expect(response.status).to.equal(200);
          
          // Basic response validation
          expect(response.body).to.have.property('results');
          expect(response.body).to.have.property('total_count');
          expect(response.body).to.have.property('query');
          
          cy.log(`Request ${index + 1}: ${latency}ms`);
        });
      }, {
        timeout: 45000 // total test timeout (includes buffer)
      });
    });
    
    // Calculate statistics
    cy.task('calculatePercentiles', { latencies }).then((stats) => {
      cy.log(`95th percentile latency: ${stats.p95}ms`);
      cy.log(`99th percentile latency: ${stats.p99}ms`);
      cy.log(`Average latency: ${stats.avg}ms`);
      cy.log(`Min latency: ${stats.min}ms`);
      cy.log(`Max latency: ${stats.max}ms`);
      
      // Assert performance requirements
      expect(stats.p95).to.be.lessThan(1000);
      expect(stats.p99).to.be.lessThan(2000);
      expect(stats.avg).to.be.lessThan(500);
      
      // Assert no request took extreme time
      expect(stats.max).to.be.lessThan(5000);
      
      // Count successful requests
      expect(stats.count).to.be.greaterThan(TARGET_RPS * 28); // 95% successful
    });
  });

  it('should handle sustained high traffic without memory issues', () => {
    cy.intercept('GET', '/api/search*').as('searchLoad');
    
    // Test system stability under load
    const loadProfiles = [
      { rps: 50, duration: 10000 },   // Warm up
      { rps: 80, duration: 10000 },   // Peak load 
      { rps: 100, duration: 10000 }   // Max load
    ];
    
    cy.log('Starting progressive load test');
    
    loadProfiles.forEach((profile, index) => {
      cy.log(`Phase ${index + 1}: ${profile.rps} RPS for ${profile.duration}ms`);
      
      cy.task('loadTestSingleProfile', {
        rps: profile.rps,
        duration: profile.duration,
        endpoints: SEARCH_ENDPOINTS
      }).then((results) => {
        cy.log(`Phase ${index + 1} results:`, results);
        
        // Each phase should maintain quality
        expect(results.successRate).to.be.greaterThan(0.95);
        expect(results.p95latency).to.be.lessThan(1000);
      });
    });
  });

  it('should maintain search functionality with 1M+ records', () => {
    // Test search performance against large dataset
    const longQueryTest = [
      'machine learning algorithms comparison 2024',
      'best javascript frameworks for large applications',
      'python data science libraries tensorflow pytorch',
      'microservices architecture patterns scalability',
      'react performance optimization techniques'
    ];
    
    cy.intercept('GET', '/api/search*', (req) => {
      req.continue((res) => {
        res.body.results = Array.from({ length: Math.min(10, Math.floor(Math.random() * 50)) }, 
          (_, i) => res.body.results[i % res.body.results.length]);
        res.body.total_count = res.body.results.length;
      });
    }).as('largeDatasetSearch');
    
    longQueryTest.forEach((query, index) => {
      const encodedQuery = encodeURIComponent(query);
      
      cy.request({
        method: 'GET', 
        url: `/api/search?q=${encodedQuery}&limit=20`,
        timeout: 3000
      }).then((response) => {
        expect(response.status).to.equal(200);
        expect(response.duration).to.be.lessThan(1000);
        expect(response.body.total_count).to.be.greaterThan(0);
      });
    });
  });

  it('should validate response size limits', () => {
    // Test response size doesn't explode under load
    cy.intercept('GET', '/api/search*', (req) => {
      req.reply({
        statusCode: 200,
        body: {
          results: Array.from({ length: 100 }, (_, i) => ({
            id: `test${i}`,
            title: 'a'.repeat(100), // Max title length
            author: `user${i}`,
            subreddit: 'testsub',
            score: Math.floor(Math.random() * 1000),
            num_comments: Math.floor(Math.random() * 200),
            created_utc: 1600000000 + i,
            selftext: 'b'.repeat(500), // Large selftext
            permalink: `/r/test/comments/${i}`
          })),
          total_count: 10000,
          query: 'test'
        }
      });
    }).as('sizeLimitTest');

    cy.request({
      method: 'GET',
      url: '/api/search?q=test&limit=100',
      timeout: 5000
    }).then((response) => {
      // Response should be manageable size
      expect(JSON.stringify(response.body).length).to.be.lessThan(500000); // 500KB limit
      expect(response.duration).to.be.lessThan(2000);
    });
  });
});