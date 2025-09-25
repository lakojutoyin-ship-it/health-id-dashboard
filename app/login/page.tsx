'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

const palette = { btn: '#e1395f', deep: '#39559e' };
const SLIDE_MS = 9000;

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [identifier, setIdentifier] = useState('');   // email (signup) OR email/patientID (login)
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fullName, setFullName] = useState('');
  const [patientId, setPatientId] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // reset confirm/error when switching modes
  useEffect(() => { setConfirm(''); setErr(null); }, [mode]);

  // slideshow
  const images = ['/hospital-1.jpeg', '/hospital-2.jpeg'];
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const len = images.length;
    const id = setInterval(() => setCurrent(p => (p + 1) % len), SLIDE_MS);
    return () => clearInterval(id);
  }, []);

  async function resolveEmail(idOrEmail: string): Promise<string> {
    if (idOrEmail.includes('@')) return idOrEmail;
    const res = await fetch(`/api/resolve-email?pid=${encodeURIComponent(idOrEmail)}`);
    const data = await res.json();
    if (!data?.email) throw new Error('Patient ID not found');
    return data.email as string;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (mode === 'signup' && password !== confirm) {
      setErr('Passwords do not match');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const email = await resolveEmail(identifier.trim());
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const email = identifier.trim();
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;

        const uid = data.user?.id;
        if (uid) {
          await supabase.from('profiles').insert({
            id: uid,
            email,
            patient_id: patientId.trim() || null,
            full_name: fullName.trim() || null,
          });
        }
      }
      window.location.href = '/dashboard';
    } catch (e: any) {
      setErr(e.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden">
      {/* slideshow track */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="h-full flex"
          style={{
            width: `${images.length * 100}%`,
            transform: `translateX(-${current * (100 / images.length)}%)`,
            transition: 'transform 1500ms ease-in-out',
          }}
        >
          {images.map((src, i) => (
            <div key={i} style={{ width: `${100 / images.length}%` }} className="h-full flex items-center justify-center">
              <div
                className="w-full h-full bg-no-repeat bg-center"
                style={{ backgroundImage: `url(${src})`, backgroundSize: 'contain' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#819ee5]/45 to-[#39559e]/65" />

      {/* card */}
      <div className="relative z-10 w-full max-w-sm rounded-[28px] bg-white/92 backdrop-blur-md shadow-[0_25px_60px_rgba(0,0,0,0.35)] border border-black/10">
        <div className="absolute -top-12 inset-x-0 mx-auto w-24 h-24 rounded-full bg-white shadow-md grid place-items-center">
          <img src="/heart-badge.png" alt="Heart" className="w-[88px] h-[88px] object-contain" />
        </div>

        <div className="px-6 pt-16 pb-7">
          <h1 className="text-center text-[#39559e] text-xl font-bold">Patient Records</h1>

          {/* tabs */}
          <div className="mt-4 flex justify-between text-sm font-semibold text-[#39559e]">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`relative pb-1 cursor-pointer ${mode === 'login' ? 'text-[#e1395f]' : ''}`}
            >
              LOG IN
              {mode === 'login' && <span className="absolute left-0 -bottom-[2px] h-[2px] w-full bg-[#e1395f]" />}
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`relative pb-1 cursor-pointer ${mode === 'signup' ? 'text-[#e1395f]' : ''}`}
            >
              SIGN UP
              {mode === 'signup' && <span className="absolute left-0 -bottom-[2px] h-[2px] w-full bg-[#e1395f]" />}
            </button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === 'signup' && (
              <input
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md bg-white px-4 py-3 border border-[#d0ced0] text-[#39559e]"
              />
            )}

            <input
              placeholder={mode === 'login' ? 'Email or Patient ID' : 'Email'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-md bg-white px-4 py-3 border border-[#d0ced0] text-[#39559e]"
            />

            {mode === 'signup' && (
              <input
                placeholder="Patient ID"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full rounded-md bg-white px-4 py-3 border border-[#d0ced0] text-[#39559e]"
              />
            )}

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md bg-white px-4 py-3 border border-[#d0ced0] text-[#39559e]"
            />

            {/* confirm password ONLY for signup */}
            {mode === 'signup' && (
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-md bg-white px-4 py-3 border border-[#d0ced0] text-[#39559e]"
              />
            )}

            {err && <p className="text-xs text-[#e1395f]">{err}</p>}

            <button
              disabled={busy}
              className="mt-1 w-full rounded-full py-3 text-white text-sm font-semibold shadow-lg disabled:opacity-60 cursor-pointer"
              style={{ background: palette.btn }}
            >
              {busy
                ? mode === 'login'
                  ? 'LOGGING IN…'
                  : 'SIGNING UP…'
                : mode === 'login'
                ? 'LOG IN'
                : 'SIGN UP'}
            </button>

            {mode === 'login' && (
              <button
                type="button"
                className="text-[12px] text-[#39559e] underline cursor-pointer"
              >
                forgot password?
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
