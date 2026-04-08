import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(event) {
    event.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/login', { username: username.trim(), role });
      localStorage.setItem('examToken', response.data.token);
      localStorage.setItem('examUser', JSON.stringify(response.data.user));
      localStorage.setItem('activeSessionId', response.data.session.id);
      if (response.data.user.role === 'admin' || response.data.user.role === 'invigilator' || response.data.user.role === 'examiner') {
        navigate('/dashboard');
      } else {
        navigate('/exam');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-cyan-100 bg-white/90 p-8 shadow-panel backdrop-blur">
        <h1 className="font-display text-3xl font-extrabold text-brand.deep">
          Smart Secure Exam Monitoring
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Start monitored exam session and activity logging.
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleLogin}>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Username</label>
            <input
              className="w-full rounded-xl border border-cyan-200 bg-white px-4 py-3 outline-none ring-brand.ocean transition focus:ring"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username (use admin for admin access)"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Role</label>
            <select
              className="w-full rounded-xl border border-cyan-200 bg-white px-4 py-3 outline-none ring-brand.ocean transition focus:ring"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="student">Student</option>
              <option value="invigilator">Invigilator</option>
              <option value="examiner">Examiner</option>
            </select>
          </div>

          {error && <p className="text-sm font-semibold text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand.ocean py-3 font-bold text-white transition hover:bg-brand.deep disabled:opacity-70"
          >
            {loading ? 'Logging in...' : 'Login and Start Session'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
