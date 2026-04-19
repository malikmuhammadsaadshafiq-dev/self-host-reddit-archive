import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Search from '../Search';
import { searchSubmissions } from '../../../lib/api';

// Mock the API
jest.mock('../../../lib/api', () => ({
  searchSubmissions: jest.fn()
));

describe('Search Component', () => {
  const mockResults = [
    {
      id: '1',
      title: 'React vs Next.js in 2024',
      author: 'dev_user',
      subreddit: 'reactjs',
      score: 250,
      num_comments: 45,
      created_utc: 1609459200,
      selftext: 'Comparing React and Next.js...',
      permalink: '/r/reactjs/comments/1/'
    },
    {
      id: '2',
      title: 'TypeScript best practices',
      author: 'ts_expert',
      subreddit: 'typescript',
      score: 180,
      num_comments: 32,
      created_utc: 1609462800,
      selftext: 'Learn TypeScript properly...',
      permalink: '/r/typescript/comments/2/'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (searchSubmissions as jest.Mock).mockResolvedValue({
      results: mockResults,
      total_count: 2,
      query: 'test'
    });
  });

  it('renders search input and button', () => {
    render(<Search />);
    
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
  });

  it('allows entering search query', () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'react' } });
    
    expect(searchInput).toHaveValue('react');
  });

  it('triggers search on form submit', async () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(searchSubmissions).toHaveBeenCalledWith('react');
    });
  });

  it('displays loading state during search', async () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.click(searchButton);
    
    expect(await screen.findByText(/loading/i)).toBeInTheDocument();
  });

  it('displays search results correctly', async () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText('React vs Next.js in 2024')).toBeInTheDocument();
      expect(screen.getByText('TypeScript best practices')).toBeInTheDocument();
    });
  });

  it('handles empty search results gracefully', async () => {
    (searchSubmissions as jest.Mock).mockResolvedValue({
      results: [],
      total_count: 0,
      query: 'nonexistent'
    });
    
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText(/no results found/i)).toBeInTheDocument();
    });
  });

  it('handles API errors gracefully', async () => {
    (searchSubmissions as jest.Mock).mockRejectedValue(new Error('Network error'));
    
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/error searching/i)).toBeInTheDocument();
    });
  });

  it('displays result metadata correctly', async () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      // Check score
      expect(screen.getByText('250 upvotes')).toBeInTheDocument();
      
      // Check comments count
      expect(screen.getByText('45 comments')).toBeInTheDocument();
      
      // Check subreddit
      expect(screen.getByText('r/reactjs')).toBeInTheDocument();
      
      // Check relative time format
      expect(screen.getAllByText(/ago/i)[0]).toBeInTheDocument();
    });
  });

  it('search button is disabled during loading', async () => {
    render(<Search />);
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    
    // First click starts search
    fireEvent.click(searchButton);
    
    // Should be disabled during loading
    expect(searchButton).toBeDisabled();
    
    await waitFor(() => {
      expect(searchButton).toBeEnabled();
    });
  });

  it('supports subreddit filtering', async () => {
    render(<Search />);
    
    // Mock response for subreddit filter
    (searchSubmissions as jest.Mock).mockResolvedValue({
      results: [mockResults[0]],
      total_count: 1,
      query: 'react'
    });
    
    const searchInput = screen.getByPlaceholderText(/search/i);
    const subredditInput = screen.getByPlaceholderText(/optional subreddit/i);
    const searchButton = screen.getByRole('button', { name: /search/i });
    
    fireEvent.change(searchInput, { target: { value: 'react' } });
    fireEvent.change(subredditInput, { target: { value: 'reactjs' } });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(searchSubmissions).toHaveBeenCalledWith('react', 'reactjs');
    });
  });
});