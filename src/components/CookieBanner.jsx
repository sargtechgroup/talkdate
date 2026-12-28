import React, { useState } from 'react';
import { Cookie } from 'lucide-react';

const COOKIE_KEY = 'talkdate_cookie_consent_v1';

export default function CookieBanner() {
  const [consent, setConsent] = useState(() => localStorage.getItem(COOKIE_KEY) || '');

  if (consent) return null;

  function choose(value) {
    localStorage.setItem(COOKIE_KEY, value);
    setConsent(value);
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 18,
        left: 18,
        right: 18,
        zIndex: 90,
        maxWidth: 920,
        margin: '0 auto',
        background: '#ffffff',
        border: '1.5px solid rgba(225, 29, 72, 0.25)',
        borderRadius: 18,
        padding: '16px 20px',
        boxShadow: '0 20px 54px rgba(31, 22, 38, 0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 240 }}>
        <Cookie size={22} color="#e11d48" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--text)' }}>Cookie &amp; Privacy Notice (19+):</strong>{' '}
          TalkDate (Sarg Tech Group) uses strictly necessary cookies and local storage to keep you signed in, secure your session, and remember preferences—with zero third-party ad tracking. Read our{' '}
          <a href="/cookies" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Cookie Policy</a>{' '}
          and{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Privacy Policy</a>.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => choose('essential')}>
          Essential Only
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => choose('all')}>
          Accept All Cookies
        </button>
      </div>
    </div>
  );
}
