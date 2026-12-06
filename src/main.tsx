import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AuthGate from './auth/AuthGate';
import UserApp from './user/UserApp';
import AdminApp from './admin/AdminApp';
import { ThemeProvider } from './ui/theme';
import { LanguageProvider } from './lib/i18n';
import { ToastProvider } from './ui/components';
import { initPWA } from './lib/pwa';
import './styles.css';

initPWA();

/**
 * Hash routing (GitHub Pages friendly):
 *   #/admin  → Admin Panel (Owner only)
 *   anything else → User App (Owner only)
 * Routing lives in the hash so the app works on static hosting without rewrites.
 */
function Root() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const isAdmin = hash.startsWith('#/admin');

  return (
    <AuthGate scope={isAdmin ? 'admin' : 'user'}>
      {onSignOut => (isAdmin ? <AdminApp onSignOut={onSignOut} /> : <UserApp onSignOut={onSignOut} />)}
    </AuthGate>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <Root />
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
);
