import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabaseClient'

// Derive a display handle from the auth user.
function handleFor(user) {
  if (!user) return 'anon'
  const meta = user.user_metadata || {}
  if (meta.username) return meta.username
  if (user.email) return user.email.split('@')[0]
  return 'user'
}

function timeAgo(iso) {
  const then = new Date(iso).getTime()
  const now = Date.now()
  const s = Math.max(0, Math.floor((now - then) / 1000))
  if (s < 60) return s + 's'
  const m = Math.floor(s / 60)
  if (m < 60) return m + 'm'
  const h = Math.floor(m / 60)
  if (h < 24) return h + 'h'
  const d = Math.floor(h / 24)
  return d + 'd'
}

function ConfigNotice() {
  return (
    <div className="card notice">
      <h1>Chirp</h1>
      <p>Supabase is not configured yet.</p>
      <p>
        Create a <code>.env.local</code> file with your Supabase project URL and
        anon key, then restart the dev server:
      </p>
      <pre>{`VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY`}</pre>
      <p>See README.md for the full setup steps.</p>
    </div>
  )
}

function Auth() {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username: username || email.split('@')[0] } },
        })
        if (error) throw error
        if (!data.session) {
          setMessage('Account created. Check your email to confirm, then sign in.')
          setMode('signin')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      setMessage(err.message || String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <h1>Chirp</h1>
      <p className="muted">A tiny X-like app.</p>
      <form onSubmit={submit}>
        {mode === 'signup' && (
          <input
            type="text"
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
        )}
        <input
          type="email"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <input
          type="password"
          placeholder="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        />
        <button type="submit" disabled={busy}>
          {busy ? '...' : mode === 'signup' ? 'Sign up' : 'Sign in'}
        </button>
      </form>
      {message && <p className="message">{message}</p>}
      <p className="muted switch">
        {mode === 'signup' ? 'Already have an account?' : 'No account yet?'}{' '}
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === 'signup' ? 'signin' : 'signup')
            setMessage('')
          }}
        >
          {mode === 'signup' ? 'Sign in' : 'Sign up'}
        </button>
      </p>
    </div>
  )
}

function Timeline({ session }) {
  const [posts, setPosts] = useState([])
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const me = handleFor(session.user)

  async function fetchPosts() {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) {
      setError(error.message)
    } else {
      setPosts(data || [])
      setError('')
    }
  }

  useEffect(() => {
    fetchPosts()
    // Live updates: refetch whenever the posts table changes.
    const channel = supabase
      .channel('public:posts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, fetchPosts)
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function post(e) {
    e.preventDefault()
    const text = content.trim()
    if (!text) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('posts').insert({
      content: text,
      username: me,
      user_id: session.user.id,
    })
    if (error) {
      setError(error.message)
    } else {
      setContent('')
      fetchPosts()
    }
    setBusy(false)
  }

  async function remove(id) {
    const { error } = await supabase.from('posts').delete().eq('id', id)
    if (error) setError(error.message)
    else fetchPosts()
  }

  return (
    <div className="timeline">
      <header className="topbar">
        <strong>Chirp</strong>
        <span className="muted">@{me}</span>
        <button className="link" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </header>

      <form className="composer" onSubmit={post}>
        <textarea
          placeholder="What's happening?"
          value={content}
          maxLength={280}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
        />
        <div className="composer-row">
          <span className="muted">{content.length}/280</span>
          <button type="submit" disabled={busy || !content.trim()}>
            {busy ? '...' : 'Chirp'}
          </button>
        </div>
      </form>

      {error && <p className="message">{error}</p>}

      <ul className="posts">
        {posts.length === 0 && <li className="muted empty">No chirps yet. Be the first!</li>}
        {posts.map((p) => (
          <li key={p.id} className="post">
            <div className="post-head">
              <span className="post-user">@{p.username}</span>
              <span className="muted">{timeAgo(p.created_at)}</span>
              {p.user_id === session.user.id && (
                <button className="link del" onClick={() => remove(p.id)}>
                  delete
                </button>
              )}
            </div>
            <div className="post-body">{p.content}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!isSupabaseConfigured) {
    return (
      <div className="wrap">
        <ConfigNotice />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="wrap">
        <p className="muted">Loading...</p>
      </div>
    )
  }

  return <div className="wrap">{session ? <Timeline session={session} /> : <Auth />}</div>
}
