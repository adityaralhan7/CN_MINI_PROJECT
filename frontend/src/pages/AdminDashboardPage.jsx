import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import SessionList from '../components/SessionList';
import SuspectUserList from '../components/SuspectUserList';
import { getSocket } from '../services/socket';

function AdminDashboardPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [username, setUsername] = useState('');
  const [sessions, setSessions] = useState([]);
  const [suspectUsers, setSuspectUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuspects, setLoadingSuspects] = useState(false);
  const [error, setError] = useState('');
  const [liveActivityEvents, setLiveActivityEvents] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('examToken');
    if (!token) {
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    fetchSuspectUsers();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join_admin');

    const handleActivity = () => setLiveActivityEvents((prev) => prev + 1);
    const handleFinalized = (payload) => {
      // Refresh suspect users when a session is finalized
      fetchSuspectUsers();
      if (username && payload?.username === username) {
        setQuery(username);
        // We don't call fetchSessions(e) because it needs an event, 
        // but we can trigger a manual fetch
        triggerManualFetch(username);
      }
    };

    socket.on('activity_logged', handleActivity);
    socket.on('session_finalized', handleFinalized);

    return () => {
      socket.off('activity_logged', handleActivity);
      socket.off('session_finalized', handleFinalized);
    };
  }, [username]);

  async function fetchSuspectUsers() {
    try {
      setLoadingSuspects(true);
      const response = await api.get('/admin/suspect-users');
      setSuspectUsers(response.data.users);
    } catch (err) {
      console.error('Failed to fetch suspect users', err);
    } finally {
      setLoadingSuspects(false);
    }
  }

  async function triggerManualFetch(uname) {
    try {
      const response = await api.get(`/admin/user/${uname.trim().toLowerCase()}`);
      setUsername(response.data.username);
      setSessions(response.data.sessions);
    } catch (err) {
      console.error('Auto refresh failed', err);
    }
  }

  async function fetchSessions(event) {
    if (event) event.preventDefault();
    setError('');

    if (!query.trim()) {
      setError('Please enter a username to search.');
      return;
    }

    try {
      setLoading(true);
      const response = await api.get(`/admin/user/${query.trim().toLowerCase()}`);
      setUsername(response.data.username);
      setSessions(response.data.sessions);
    } catch (err) {
      setSessions([]);
      setError(err.response?.data?.message || 'Failed to fetch sessions. Login as admin for this route.');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectSuspect(uname) {
    setQuery(uname);
    triggerManualFetch(uname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogout() {
    const sessionId = localStorage.getItem('activeSessionId');
    try {
      if (sessionId) {
        await api.post('/logout', { sessionId });
      }
    } catch (error) {
      console.error('Logout finalize failed', error);
    } finally {
      localStorage.removeItem('examToken');
      localStorage.removeItem('examUser');
      localStorage.removeItem('activeSessionId');
      navigate('/');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-cyan-100 bg-white/90 p-6 shadow-panel sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-brand.deep">Admin Monitoring Dashboard</h1>
          <p className="text-sm text-slate-600">Review suspected cheating and monitor candidate sessions.</p>
          <div className="mt-2 flex gap-2">
            <p className="inline-flex rounded-full bg-brand.mist px-3 py-1 text-xs font-bold text-brand.deep">
              Live activity events: {liveActivityEvents}
            </p>
            <p className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
              High risk candidates: {suspectUsers.length}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white transition hover:bg-rose-700"
        >
          Logout
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-cyan-100 bg-white/90 p-4 shadow-panel">
            <h2 className="mb-3 font-display text-lg font-bold text-slate-800">Search Candidate</h2>
            <form onSubmit={fetchSessions} className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                className="w-full rounded-xl border border-cyan-200 bg-white px-4 py-3 outline-none ring-brand.ocean transition focus:ring"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by username"
              />
              <button
                type="submit"
                className="rounded-xl bg-brand.ocean px-5 py-3 font-bold text-white transition hover:bg-brand.deep"
                disabled={loading}
              >
                {loading ? 'Searching...' : 'Search'}
              </button>
            </form>
            {error && <p className="mt-3 rounded-xl bg-rose-100 px-4 py-2 text-xs font-semibold text-rose-700">{error}</p>}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-800">
                {username ? `Sessions for ${username}` : 'Recent Sessions'}
              </h2>
              {username && (
                <button 
                  onClick={() => { setUsername(''); setSessions([]); setQuery(''); }}
                  className="text-xs font-bold text-brand.ocean hover:underline"
                >
                  Clear Results
                </button>
              )}
            </div>
            <SessionList sessions={sessions} />
          </section>
        </div>

        <aside className="space-y-6">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-rose-700">Suspects (Score {'>'} 50)</h2>
              <button 
                onClick={fetchSuspectUsers}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
                disabled={loadingSuspects}
              >
                {loadingSuspects ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            <div className="max-h-[600px] overflow-y-auto pr-1">
              <SuspectUserList users={suspectUsers} onSelectUser={handleSelectSuspect} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default AdminDashboardPage;

