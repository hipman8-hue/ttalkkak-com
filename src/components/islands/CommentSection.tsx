import { useState } from 'react';
import VoteButton from './VoteButton';

interface Comment {
  id: string;
  displayName: string;
  avatarUrl?: string;
  trustLevel: number;
  body: string;
  upvotes: number;
  createdAt: string;
}

interface Props {
  contentId: string;
  contentType: 'article' | 'tool' | 'discussion';
}

const TRUST_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: '신규', color: '#94a3b8' },
  1: { label: '활동', color: '#60a5fa' },
  2: { label: '신뢰', color: '#34d399' },
  3: { label: '기여자', color: '#a855f7' },
  4: { label: '모더레이터', color: '#fbbf24' },
};

export default function CommentSection({ contentId, contentType }: Props) {
  const [comments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoggedIn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    // TODO: Submit to Supabase when connected
    setNewComment('');
  };

  function timeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return '방금';
    if (diffMin < 60) return `${diffMin}분 전`;
    if (diffHour < 24) return `${diffHour}시간 전`;
    if (diffDay < 7) return `${diffDay}일 전`;
    return date.toLocaleDateString('ko-KR');
  }

  return (
    <div style={{ marginTop: 'var(--space-6)' }}>
      <h3
        style={{
          fontSize: 'var(--text-heading)',
          fontWeight: 'var(--weight-semibold)',
          marginBottom: 'var(--space-4)',
        }}
      >
        댓글 {comments.length > 0 && `(${comments.length})`}
      </h3>

      {/* Comment input */}
      <form onSubmit={handleSubmit} style={{ marginBottom: 'var(--space-4)' }}>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={
            isLoggedIn
              ? '댓글을 작성하세요...'
              : '댓글을 작성하려면 로그인이 필요합니다.'
          }
          disabled={!isLoggedIn}
          maxLength={5000}
          style={{
            width: '100%',
            minHeight: '80px',
            padding: 'var(--space-3)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--glass-border)',
            background: 'var(--glass-bg)',
            color: 'var(--color-on-surface)',
            fontSize: 'var(--text-small)',
            fontFamily: 'var(--font-sans)',
            resize: 'vertical',
            outline: 'none',
          }}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 'var(--space-2)',
          }}
        >
          <span
            style={{
              fontSize: 'var(--text-caption)',
              color: 'var(--color-on-surface-subtle)',
            }}
          >
            {newComment.length}/5000
          </span>
          <button
            type="submit"
            disabled={!isLoggedIn || !newComment.trim()}
            style={{
              padding: '8px 20px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: newComment.trim()
                ? 'var(--color-primary)'
                : 'var(--glass-bg)',
              color: newComment.trim()
                ? 'white'
                : 'var(--color-on-surface-subtle)',
              cursor: newComment.trim() ? 'pointer' : 'not-allowed',
              fontSize: 'var(--text-small)',
              fontWeight: 'var(--weight-medium)',
            }}
          >
            작성
          </button>
        </div>
      </form>

      {/* Comments list */}
      {comments.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: 'var(--space-8)',
            color: 'var(--color-on-surface-subtle)',
          }}
        >
          아직 댓글이 없습니다. 첫 댓글을 작성해보세요!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {comments.map((comment) => {
            const trust = TRUST_LABELS[comment.trustLevel] || TRUST_LABELS[0];
            return (
              <div
                key={comment.id}
                style={{
                  padding: 'var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--glass-border)',
                  background: 'var(--glass-bg)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    marginBottom: 'var(--space-2)',
                  }}
                >
                  {comment.avatarUrl && (
                    <img
                      src={comment.avatarUrl}
                      alt={comment.displayName}
                      style={{ width: 24, height: 24, borderRadius: '50%' }}
                    />
                  )}
                  <span
                    style={{
                      fontSize: 'var(--text-small)',
                      fontWeight: 'var(--weight-medium)',
                    }}
                  >
                    {comment.displayName}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--text-caption)',
                      color: trust.color,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      background: `${trust.color}15`,
                    }}
                  >
                    {trust.label}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--text-caption)',
                      color: 'var(--color-on-surface-subtle)',
                      marginLeft: 'auto',
                    }}
                  >
                    {timeAgo(comment.createdAt)}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 'var(--text-small)',
                    lineHeight: '1.6',
                    color: 'var(--color-on-surface)',
                    marginBottom: 'var(--space-2)',
                  }}
                >
                  {comment.body}
                </p>
                <VoteButton
                  targetId={comment.id}
                  targetType="comment"
                  initialUpvotes={comment.upvotes}
                  size="sm"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
