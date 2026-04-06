import { useState } from 'react';

interface Props {
  targetId: string;
  targetType: 'article' | 'comment' | 'tool';
  initialUpvotes: number;
  size?: 'sm' | 'md';
}

export default function VoteButton({
  targetId,
  targetType,
  initialUpvotes,
  size = 'md',
}: Props) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [voted, setVoted] = useState(false);

  const handleVote = () => {
    if (voted) {
      setUpvotes((prev) => prev - 1);
      setVoted(false);
    } else {
      setUpvotes((prev) => prev + 1);
      setVoted(true);
    }
    // TODO: Send vote to Supabase when connected
  };

  const isSmall = size === 'sm';

  return (
    <button
      onClick={handleVote}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSmall ? '4px' : '6px',
        padding: isSmall ? '2px 8px' : '4px 12px',
        borderRadius: '6px',
        border: `1px solid ${voted ? 'rgba(129, 140, 248, 0.3)' : 'var(--glass-border)'}`,
        background: voted ? 'rgba(129, 140, 248, 0.1)' : 'transparent',
        color: voted ? '#818cf8' : 'var(--color-on-surface-muted)',
        cursor: 'pointer',
        fontSize: isSmall ? '0.75rem' : '0.875rem',
        transition: 'all 150ms ease-out',
      }}
    >
      <svg
        width={isSmall ? 12 : 14}
        height={isSmall ? 12 : 14}
        viewBox="0 0 24 24"
        fill={voted ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="m12 4-8 8h5v8h6v-8h5Z" />
      </svg>
      {upvotes}
    </button>
  );
}
