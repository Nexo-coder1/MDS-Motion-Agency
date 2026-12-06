import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { Mail, Lock, Eye, EyeOff, ArrowRight, KeyRound, UserPlus, ShieldCheck, ArrowLeft } from 'lucide-react';
import { auth } from '../firebase';
import { isOwner, signInOwner, signOutCurrentUser, subscribeToAuth } from '../services/auth';
import { Button, Field, Spinner, useToast } from '../ui/components';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useLang } from '../lib/i18n';

type Mode = 'signin' | 'forgot' | 'signup';

function errorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Email or password is incorrect.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorised in Firebase Authentication settings.';
    case 'auth/email-already-in-use':
      return 'An account already exists for this email.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    default:
      return error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.';
  }
}

export default function AuthGate({ children, scope }: { children: (onSignOut: () => void) => ReactNode; scope: 'user' | 'admin' }) {
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [created, setCreated] = useState(false);
  const { toast } = useToast();
  const { t } = useLang();

  useEffect(() => subscribeToAuth(next => { setUser(next); setChecking(false); }), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInOwner(email, password);
      } else if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, email.trim());
        setResetSent(true);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        await signOutCurrentUser();
        setCreated(true);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPassword('');
      setBusy(false);
    }
  };

  const signOut = async () => {
    try { await signOutCurrentUser(); } catch (err) { toast(errorMessage(err), 'err'); }
  };

  if (checking) return <Spinner label="Checking session…" />;

  if (user && isOwner(user)) return <>{children(() => void signOut())}</>;

  if (user) {
    return (
      <div className="auth-wrap">
        <div className="auth-card card card-pad-lg center">
          <div className="auth-brand">
            <span className="logo lg">M</span>
            <div className="auth-title">Not authorised</div>
            <p className="muted small">This account is signed in but is not the Owner account. {scope === 'admin' ? 'The Admin Panel' : 'This app'} is restricted to the Owner.</p>
          </div>
          <Button block icon={<ArrowRight size={17} />} onClick={() => void signOut()}>Sign out</Button>
        </div>
      </div>
    );
  }

  const heading = mode === 'signin' ? 'Welcome back' : mode === 'forgot' ? 'Reset password' : 'Create account';
  const sub =
    mode === 'signin'
      ? 'Sign in to your MDS Motion workspace'
      : mode === 'forgot'
        ? 'We will email you a secure reset link'
        : 'Join the MDS Motion workspace with your invite';

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="logo lg">M</span>
          <div>
            <div className="auth-title">{heading}</div>
            <p className="muted small">{sub}</p>
          </div>
        </div>

        <div className="card card-pad-lg">
          {mode === 'signin' && (
            <>
              <div className="row-between" style={{ marginBottom: 6 }}>
                <Badge2>Owner sign-in</Badge2>
                <ThemeToggle />
              </div>
            </>
          )}
          {mode !== 'signin' && (
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: 12, paddingLeft: 0 }} onClick={() => { setMode('signin'); setError(''); setResetSent(false); setCreated(false); }}>
              <ArrowLeft size={16} /> Back to sign in
            </button>
          )}

          {resetSent && (
            <div className="notice ok" style={{ marginBottom: 14 }}>
              A password reset link has been sent to <strong>{email}</strong>. Check your inbox.
            </div>
          )}
          {created && (
            <div className="notice ok" style={{ marginBottom: 14 }}>
              Account created. The Owner will activate your access shortly.
            </div>
          )}

          <form onSubmit={submit}>
            <Field label={t('email')}>
              <div className="input-group">
                <Mail size={17} />
                <input type="email" autoComplete="username" required value={email} disabled={busy} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            </Field>

            {mode !== 'forgot' && (
              <Field label={t('password')}>
                <div className="input-group">
                  <Lock size={17} />
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    disabled={busy}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button type="button" className="btn-icon plain" style={{ width: 28, height: 28 }} onClick={() => setShowPw(s => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
            )}

            {error && <div className="notice err" role="alert" style={{ marginBottom: 12 }}>{error}</div>}

            <Button type="submit" block loading={busy} icon={mode === 'forgot' ? <KeyRound size={17} /> : mode === 'signup' ? <UserPlus size={17} /> : <ShieldCheck size={17} />}>
              {mode === 'signin' ? t('signIn') : mode === 'forgot' ? 'Send reset link' : 'Create account'}
            </Button>
          </form>

          {mode === 'signin' && (
            <div className="row-between" style={{ marginTop: 14 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => { setMode('forgot'); setError(''); }}>{t('forgot')}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => { setMode('signup'); setError(''); }}>Have an invite?</button>
            </div>
          )}
        </div>
        <p className="center tiny faint mt-16">Protected by Firebase Authentication · MDS Motion Agency</p>
      </div>
    </div>
  );
}

function Badge2({ children }: { children: ReactNode }) {
  return <span className="badge badge-primary">{children}</span>;
}
