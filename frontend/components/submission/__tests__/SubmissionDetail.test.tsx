import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SubmissionDetail from '../SubmissionDetail';
import { getSubmission } from '../../../lib/api';
import { useRouter } from 'next/router';

// Mock the API and router
jest.mock('../../../lib/api', () => ({
  getSubmission: jest.fn()
}));

jest.mock('next/router', () => ({
  useRouter: jest.fn()
}));

describe('SubmissionDetail Component', () => {
  const mockSubmission = {
    id: 'test123',
    title: 'Understanding React Server Components',
    author: 'react_expert',
    subreddit: 'reactjs',
    score: 1587,
    num_comments: 234,
    created_utc: 1609459200,
    selftext: 'React Server Components (RSC) are a new way to build React applications...',
    permalink: '/r/reactjs/comments/test123/understanding_react_server_components/'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      back: jest.fn()
    });
    (getSubmission as jest.Mock).mockResolvedValue(mockSubmission);
  });

  it('displays loading state initially', () => {
    render(<SubmissionDetail id="test123" />);
    
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('fetches and displays submission details', async () => {
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      expect(getSubmission).toHaveBeenCalledWith('test123');
      expect(screen.getByText('Understanding React Server Components')).toBeInTheDocument();
    });
  });

  it('displays submission metadata correctly', async () => {
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      expect(screen.getByText('Understanding React Server Components')).toBeInTheDocument();
      expect(screen.getByText('by react_expert')).toBeInTheDocument();
      expect(screen.getByText('r/reactjs')).toBeInTheDocument();
      expect(screen.getByText('1,587 upvotes')).toBeInTheDocument();
      expect(screen.getByText('234 comments')).toBeInTheDocument();
    });
  });

  it('displays the submission content', async () => {
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      const content = screen.getByText(/React Server Components/);
      expect(content).toBeInTheDocument();
    });
  });

  it('handles API fetch error gracefully', async () => {
    (getSubmission as jest.Mock).mockRejectedValue(new Error('Post not found'));
    
    render(<SubmissionDetail id="nonexistent" />);
    
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/failed to load submission/i)).toBeInTheDocument();
    });
  });

  it('handles vertical scroll for long content', async () => {
    const longContent = 'A'.repeat(1000);
    const longSubmission = {
      ...mockSubmission,
      selftext: longContent
    };
    
    (getSubmission as jest.Mock).mockResolvedValue(longSubmission);
    
    const { container } = render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      // Check that content is scrollable (implicit by rendering)
      expect(screen.getByText(longContent)).toBeInTheDocument();
      
      // Check container has overflow styling
      const detailContainer = container.querySelector('[data-testid="submission-detail"]');
      if (detailContainer) {
        const computedStyle = window.getComputedStyle(detailContainer);
        expect(['auto', 'scroll'].some(word => computedStyle.overflow.includes(word))).toBe(true);
      }
    });
  });

  it('has back button functionality', async () => {
    const mockRouter = {
      back: jest.fn()
    };
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      const backButton = screen.getByRole('button', { name: /back/i });
      fireEvent.click(backButton);
      expect(mockRouter.back).toHaveBeenCalled();
    });
  });

  it('formats large numbers appropriately', async () => {
    const highScoreSubmission = {
      ...mockSubmission,
      score: 256489,
      num_comments: 15607
    };
    
    (getSubmission as jest.Mock).mockResolvedValue(highScoreSubmission);
    
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      expect(screen.getByText('256.5k upvotes')).toBeInTheDocument();
      expect(screen.getByText('15.6k comments')).toBeInTheDocument();
    });
  });

  it('navigates back to search results', async () => {
    const mockRouter = {
      back: jest.fn(),
      push: jest.fn()
    };
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      const backButton = screen.getByRole('button', { name: /← back to search/i });
      fireEvent.click(backButton);
      expect(mockRouter.back).toHaveBeenCalled();
    });
  });

  it('handles Reddit URL formatting', async () => {
    (getSubmission as jest.Mock).mockResolvedValue({
      ...mockSubmission,
      permalink: '/r/reactjs/comments/test123/My Test Post Title/'
    });
    
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      const redditLink = screen.getByRole('link', { name: /view on reddit/i });
      expect(redditLink).toHaveAttribute('href', expect.stringContaining('/r/reactjs/comments/test123'));
    });
  });

  it('renders markdown-like formatting in selftext', async () => {
    const formattedContent = `**Bold text** *italic* \`\`\`\ncode block\`\`\`\`
- list item 1
- list item 2
\`inline code\``;
    
    (getSubmission as jest.Mock).mockResolvedValue({
      ...mockSubmission,
      selftext: formattedContent
    });
    
    render(<SubmissionDetail id="test123" />);
    
    await waitFor(() => {
      // Basic markdown elements should render
      expect(screen.getByText('Bold text')).toBeInTheDocument();
      expect(screen.getByText('italic')).toBeInTheDocument();
    });
  });
});