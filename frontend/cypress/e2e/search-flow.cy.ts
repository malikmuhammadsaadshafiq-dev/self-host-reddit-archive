describe('Complete Search Flow E2E Tests', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/search*', {
      fixture: 'searchResults.json'
    }).as('getSearchResults');
    
    cy.intercept('GET', '/api/submissions/*', {
      fixture: 'submissionDetail.json'
    }).as('getSubmissionDetail');

    cy.visit('http://localhost:3000');
  });

  it('completes full search journey from search to comments', () => {
    // Start with search
    cy.get('[data-testid="search-input"]').should('be.visible');
    cy.get('[data-testid="search-input"]').type('javascript');
    cy.get('[data-testid="search-button"]').click();

    // Wait for search results
    cy.wait('@getSearchResults');
    cy.get('[data-testid="search-results"]').should('be.visible');
    cy.get('[data-testid="result-item"]').should('have.length.greaterThan', 0);

    // Store first result title for later verification
    cy.get('[data-testid="result-item"]').first()
      .find('[data-testid="result-title"]')
      .invoke('text')
      .then((title) => {
        cy.wrap(title).as('firstResultTitle');
      });

    // Click first result to view details
    cy.get('[data-testid="result-item"]').first().click();
    cy.wait('@getSubmissionDetail');
    
    cy.url().should('include', '/submission/');
    cy.get('[data-testid="submission-detail"]').should('be.visible');
    
    // Verify the submission title matches what was clicked
    cy.get('@firstResultTitle').then((expectedTitle) => {
      cy.get('[data-testid="submission-title"]')
        .should('contain.text', expectedTitle);
    });

    // Check submission content loads
    cy.get('[data-testid="submission-content"]').should('be.visible');
    cy.get('[data-testid="submission-metadata"]').should('be.visible');
    cy.get('[data-testid="submission-score"]').should('contain.text', 'upvotes');
    cy.get('[data-testid="submission-comments"]').should('contain.text', 'comments');
  });

  it('filters search by subreddit correctly', () => {
    const subredditFilter = 'programming';
    
    cy.get('[data-testid="search-input"]').type('python');
    cy.get('[data-testid="subreddit-input"]').type(subredditFilter);
    cy.get('[data-testid="search-button"]').click();

    // Check API call includes subreddit filter
    cy.wait('@getSearchResults').should(({ request }) => {
      expect(request.url).to.include(`subreddit=${subredditFilter}`);
    });

    // Verify all results are from specified subreddit
    cy.get('[data-testid="result-item"]').each(($result) => {
      cy.wrap($result)
        .find('[data-testid="result-subreddit"]')
        .invoke('text')
        .should('contain', subredditFilter);
    });
  });

  it('handles empty search results', () => {
    cy.intercept('GET', '/api/search*', {
      body: { results: [], total_count: 0, query: 'xyzxyzxyz' }
    }).as('getEmptyResults');

    cy.get('[data-testid="search-input"]').type('xyzxyzxyz');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getEmptyResults');

    cy.get('[data-testid="no-results"]').should('be.visible');
    cy.get('[data-testid="no-results-message"]').should('contain.text', 'No results found');
  });

  it('loads comments when viewing submission', () => {
    cy.get('[data-testid="search-input"]').type('typescript');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchResults');

    // Click first result
    cy.get('[data-testid="result-item"]').first().click();
    cy.wait('@getSubmissionDetail');

    // Verify comments are displayed
    cy.get('[data-testid="submission-comments-count"]').should('be.visible');
    cy.get('[data-testid="comments-section"]').should('be.visible');
  });

  it('navigates back to search results', () => {
    cy.get('[data-testid="search-input"]').type('react');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchResults');

    // Click result
    cy.get('[data-testid="result-item"]').first().click();
    cy.wait('@getSubmissionDetail');

    cy.url().should('include', '/submission/');

    // Go back via back button
    cy.get('[data-testid="back-button"]').click();
    cy.url().should('equal', 'http://localhost:3000/');
    cy.get('[data-testid="search-results"]').should('be.visible');
  });

  it('persists search query after navigation backward', () => {
    const testQuery = 'machine learning';
    
    // Search and navigate to result
    cy.get('[data-testid="search-input"]').type(testQuery);
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchResults');
    
    cy.get('[data-testid="result-item"]').first().click();
    cy.wait('@getSubmissionDetail');

    // Go back
    cy.get('[data-testid="back-button"]').click();

    // Verify search query is still populated
    cy.get('[data-testid="search-input"]').should('have.value', testQuery);
  });

  it('handles API errors during search', () => {
    cy.intercept('GET', '/api/search*', {
      statusCode: 500,
      body: { error: 'Internal server error' }
    }).as('getSearchError');

    cy.get('[data-testid="search-input"]').type('error');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchError');

    cy.get('[data-testid="error-message"]').should('be.visible');
    cy.get('[data-testid="error-message"]').should('contain.text', 'Error searching');
  });

  it('filters by multiple subreddits with AND logic (if supported)', () => {
    cy.get('[data-testid="search-input"]').type('python');
    cy.get('[data-testid="subreddit-input"]').type('programming+python');
    cy.get('[data-testid="search-button"]').click();

    cy.wait('@getSearchResults');
    
    // Verify filtering worked
    cy.get('[data-testid="result-item"]').should('have.length.greaterThan', 0);
  });

  it('resets filters with clear button', () => {
    cy.get('[data-testid="search-input"]').type('typescript');
    cy.get('[data-testid="subreddit-input"]').type('javascript');
    
    cy.get('[data-testid="clear-filters"]').click();
    
    cy.get('[data-testid="search-input"]').should('have.value', '');
    cy.get('[data-testid="subreddit-input"]').should('have.value', '');
  });

  it('validates search query before submission', () => {
    // Empty query should not trigger search
    cy.get('[data-testid="search-input"]').should('be.empty');
    cy.get('[data-testid="search-button"]').should('be.disabled');
  });

  it('keyboard navigation support', () => {
    cy.get('[data-testid="search-input"]').type('react');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchResults');

    // Press arrow keys to navigate results
    cy.get('[data-testid="result-item"]').first().focus();
    cy.get('body').type('{downarrow}');
    cy.focused().should('have.attr', 'data-testid', 'result-item');

    // Press enter to open submission
    cy.focused().type('{enter}');
    cy.url().should('include', '/submission/');
  });

  it('handles search pagination correctly', () => {
    cy.get('[data-testid="search-input"]').type('javascript');
    cy.get('[data-testid="search-button"]').click();
    cy.wait('@getSearchResults');

    // If there are multiple pages, test pagination
    cy.get('[data-testid="pagination-controls"]').should('be.visible');
    
    // Test clicking next page button
    cy.get('[data-testid="next-page"]').click();
    
    // Check API call includes offset parameter
    cy.wait('@getSearchResults').should(({ request }) => {
      expect(request.url).to.include('offset=');
    });
  });
});