import { useState, useEffect } from 'react';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || '';

interface User {
  id: string;
  email?: string;
  user_metadata?: {
    avatar_url?: string;
    full_name?: string;
    user_name?: string;
  };
}

export default function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabaseUrl) {
      setLoading(false);
      return;
    }

    // Check current session
    fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${localStorage.getItem('sb-access-token') || ''}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.id) setUser(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const signIn = async (provider: 'github' | 'google') => {
    if (!supabaseUrl) return;
    const redirectTo = window.location.origin + '/auth/callback';
    window.location.href = `${supabaseUrl}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}`;
  };

  const signOut = () => {
    localStorage.removeItem('sb-access-token');
    localStorage.removeItem('sb-refresh-token');
    setUser(null);
    window.location.reload();
  };

  if (loading) return null;

  if (!supabaseUrl) {
    return (
      <button
        style={{
          padding: '8px 16px',
          borderRadius: '8px',
          border: '1px solid var(--glass-border)',
          background: 'var(--glass-bg)',
          color: 'var(--color-on-surface)',
          cursor: 'not-allowed',
          fontSize: '0.875rem',
          opacity: 0.5,
        }}
        disabled
      >
        로그인 (설정 필요)
      </button>
    );
  }

  if (user) {
    const name =
      user.user_metadata?.full_name ||
      user.user_metadata?.user_name ||
      user.email?.split('@')[0] ||
      '사용자';
    const avatar = user.user_metadata?.avatar_url;

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {avatar && (
          <img
            src={avatar}
            alt={name}
            style={{ width: 28, height: 28, borderRadius: '50%' }}
          />
        )}
        <span style={{ fontSize: '0.875rem', color: 'var(--color-on-surface)' }}>
          {name}
        </span>
        <button
          onClick={signOut}
          style={{
            padding: '4px 12px',
            borderRadius: '6px',
            border: '1px solid var(--glass-border)',
            background: 'transparent',
            color: 'var(--color-on-surface-muted)',
            cursor: 'pointer',
            fontSize: '0.75rem',
          }}
        >
          로그아웃
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      <button
        onClick={() => signIn('github')}
        style={{
          padding: '8px 16px',
          borderRadius: '8px',
          border: '1px solid var(--glass-border)',
          background: 'var(--glass-bg)',
          color: 'var(--color-on-surface)',
          cursor: 'pointer',
          fontSize: '0.875rem',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
        </svg>
        GitHub
      </button>
      <button
        onClick={() => signIn('google')}
        style={{
          padding: '8px 16px',
          borderRadius: '8px',
          border: '1px solid var(--glass-border)',
          background: 'var(--glass-bg)',
          color: 'var(--color-on-surface)',
          cursor: 'pointer',
          fontSize: '0.875rem',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l3.56-2.77.01-.54Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" />
        </svg>
        Google
      </button>
    </div>
  );
}
