import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { sendActivity } from '../utils/activityTracker';

function StudentExamPage() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const sessionId = localStorage.getItem('activeSessionId') || '';
  const token = localStorage.getItem('examToken') || '';

  useEffect(() => {
    const token = localStorage.getItem('examToken');
    if (!token) {
      navigate('/');
      return;
    }

    async function fetchQuestions() {
      try {
        setLoading(true);
        const response = await api.get('/exam/questions');
        setQuestions(response.data.questions || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load exam questions');
      } finally {
        setLoading(false);
      }
    }

    fetchQuestions();
  }, [navigate]);

  useEffect(() => {
    const sessionId = localStorage.getItem('activeSessionId');
    if (!sessionId) return undefined;

    let lastActiveStart = new Date();

    const logCurrentVisit = async (eventType) => {
      const end = new Date();
      await sendActivity({
        sessionId,
        websiteUrl: window.location.href,
        startTime: lastActiveStart.toISOString(),
        endTime: end.toISOString(),
        eventType,
        referrer: document.referrer || 'direct',
      });
      lastActiveStart = new Date();
    };

    const onVisibilityChange = async () => {
      if (document.hidden) {
        await logCurrentVisit('TAB_HIDDEN');
      } else {
        await logCurrentVisit('TAB_VISIBLE');
      }
    };

    const onBlur = async () => {
      await logCurrentVisit('WINDOW_BLUR');
    };

    const onFocus = async () => {
      await logCurrentVisit('WINDOW_FOCUS');
    };

    const intervalId = window.setInterval(async () => {
      const end = new Date();
      await sendActivity({
        sessionId,
        websiteUrl: window.location.href,
        startTime: lastActiveStart.toISOString(),
        endTime: end.toISOString(),
        eventType: 'WEB_VISIT',
        referrer: document.referrer || 'direct',
      });
      lastActiveStart = new Date();
    }, 30000);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const answeredCount = useMemo(
    () => Object.values(answers).filter(Boolean).length,
    [answers]
  );

  function onSelect(questionId, selectedOption) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: selectedOption,
    }));
  }

  async function copyToClipboard(text) {
    if (!text) return;
    await navigator.clipboard.writeText(text);
  }

  async function submitTest() {
    const sessionId = localStorage.getItem('activeSessionId');
    if (!sessionId) {
      setError('No active session found. Please login again.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const payload = questions.map((question) => ({
        questionId: question.id,
        selectedOption: answers[question.id] || '',
      }));

      const response = await api.post('/exam/submit', {
        sessionId,
        answers: payload,
      });

      await api.post('/logout', { sessionId });
      localStorage.removeItem('activeSessionId');
      setResult(response.data.result);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit test');
    } finally {
      setSubmitting(false);
    }
  }

  function goAdminPage() {
    navigate('/dashboard');
  }

  if (loading) {
    return <div className="p-8 text-center font-semibold text-slate-700">Loading Computer Networks exam...</div>;
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-3xl border border-cyan-100 bg-white/90 p-8 shadow-panel">
          <h1 className="font-display text-3xl font-extrabold text-brand.deep">Test Submitted</h1>
          <p className="mt-2 text-slate-600">Your exam session has been finalized and monitored logs are saved.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-cyan-50 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">Score</p>
              <p className="mt-1 text-2xl font-extrabold text-brand.deep">{result.score} / {result.totalQuestions}</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">Percentage</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-700">{result.percentage}%</p>
            </div>
          </div>

          <button
            onClick={goAdminPage}
            className="mt-6 rounded-xl bg-brand.ocean px-5 py-3 font-semibold text-white"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 rounded-3xl border border-cyan-100 bg-white/90 p-6 shadow-panel">
        <h1 className="font-display text-3xl font-extrabold text-brand.deep">Computer Networks MCQ Test</h1>
        <p className="mt-2 text-sm text-slate-600">Answer all 10 questions, then submit to finalize your monitored session.</p>
        <p className="mt-3 inline-flex rounded-full bg-brand.mist px-3 py-1 text-xs font-bold text-brand.deep">
          Answered: {answeredCount} / {questions.length}
        </p>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-bold uppercase text-amber-700">Networking Monitor Mode</p>
          <p className="mt-1 text-xs text-amber-900">
            For full external website capture without browser extension, run the local network proxy monitor and paste session/token there.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => copyToClipboard(sessionId)}
              className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white"
            >
              Copy Session ID
            </button>
            <button
              type="button"
              onClick={() => copyToClipboard(token)}
              className="rounded-lg bg-amber-700 px-3 py-2 text-xs font-bold text-white"
            >
              Copy JWT Token
            </button>
          </div>
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl bg-rose-100 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}

      <div className="space-y-4">
        {questions.map((question, index) => (
          <div key={question.id} className="rounded-2xl border border-cyan-100 bg-white/90 p-5 shadow-panel">
            <p className="font-semibold text-slate-800">{index + 1}. {question.question}</p>
            <div className="mt-3 grid gap-2">
              {question.options.map((option) => (
                <label key={`${question.id}-${option}`} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <input
                    type="radio"
                    name={question.id}
                    checked={answers[question.id] === option}
                    onChange={() => onSelect(question.id, option)}
                  />
                  <span className="text-sm text-slate-700">{option}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <button
          onClick={submitTest}
          disabled={submitting}
          className="rounded-xl bg-brand.ocean px-6 py-3 font-bold text-white disabled:opacity-70"
        >
          {submitting ? 'Submitting...' : 'Submit Test and Finish Session'}
        </button>
      </div>
    </div>
  );
}

export default StudentExamPage;
