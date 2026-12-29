import React, { useState } from 'react';
import { Scale, CreditCard, Lock, ShieldCheck, Smartphone, Download, Cookie } from 'lucide-react';
import { LEGAL_DOCS } from '../../shared/legalContent.js';

export default function LegalView({ initialTab = 'tos', deferredPrompt, onInstallPwa, showToast }) {
  const [tab, setTab] = useState(initialTab); // download | tos | payment | privacy | cookies | guidelines

  const tabs = [
    { id: 'download', label: 'Download App (Android & iOS)', icon: Smartphone },
    { id: 'tos', label: 'Terms of Service (19+)', icon: Scale },
    { id: 'payment', label: 'Payment & Token Terms', icon: CreditCard },
    { id: 'privacy', label: 'Privacy Policy', icon: Lock },
    { id: 'cookies', label: 'Cookie Policy', icon: Cookie },
    { id: 'guidelines', label: 'Community Guidelines', icon: ShieldCheck }
  ];

  const activeDoc = LEGAL_DOCS[tab] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <span className="badge badge-rose" style={{ marginBottom: 6 }}>19+ ADULTS ONLY • SARG TECH GROUP LEGAL &amp; APPS</span>
        <h2 style={{ fontSize: '1.85rem' }}>Legal Policies, Cookie Notice &amp; App Downloads</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Full public URLs ready for Apple App Store, Google Play Store &amp; Stripe: <code>/terms</code>, <code>/payment-terms</code>, <code>/privacy</code>, <code>/cookies</code>, <code>/community-guidelines</code>.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'download' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-emerald" style={{ width: 'fit-content' }}>INSTANT INSTALL • WORKS NOW</span>
            <h3 style={{ fontSize: '1.35rem' }}>Install TalkDate App (Phone &amp; PC)</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Install TalkDate directly to your home screen with full-screen mode, live video dating, and push notifications—no store wait required.
            </p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 'auto' }}
              onClick={() => {
                if (onInstallPwa && deferredPrompt) {
                  onInstallPwa();
                } else {
                  showToast('On iPhone Safari: tap Share → "Add to Home Screen". On Android Chrome: tap Menu (⋮) → "Install App".');
                }
              }}
            >
              <Download size={16} /> Install TalkDate Now
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="badge badge-gold">ANDROID • DIRECT DOWNLOAD</span>
              <span className="badge badge-emerald">v{import.meta.env?.VITE_APP_VERSION || '1.0.0'}</span>
            </div>
            <h3 style={{ fontSize: '1.35rem' }}>Download for Android</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Direct 1-click <code>TalkDate-Android.apk</code> (Build <strong>v{import.meta.env?.VITE_APP_VERSION || '1.0.0'}</strong>) with native Camera, Microphone &amp; Push Notifications.
            </p>
            <a
              href="/downloads/TalkDate-Android.apk"
              download={`TalkDate-Android-v${import.meta.env?.VITE_APP_VERSION || '1.0.0'}.apk`}
              className="btn btn-gold"
              style={{ marginTop: 'auto', textDecoration: 'none' }}
            >
              <Download size={15} /> Download APK (v{import.meta.env?.VITE_APP_VERSION || '1.0.0'})
            </a>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-purple" style={{ width: 'fit-content' }}>iOS • iPHONE &amp; iPAD</span>
            <h3 style={{ fontSize: '1.35rem' }}>Get on iPhone &amp; iPad</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Apple App Store submission ready (<code>com.sargtechgroup.talkdate</code>). Install instantly on iPhone today via Safari with full-screen native app mode.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: 'auto' }}
              onClick={() =>
                showToast(
                  'On iPhone Safari: tap the Share button (↑) at the bottom, then tap "Add to Home Screen" to install TalkDate!'
                )
              }
            >
              <Smartphone size={15} /> Install on iPhone / iPad (iOS)
            </button>
          </div>
        </div>
      )}

      {activeDoc && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7, fontSize: '0.92rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ fontSize: '1.5rem' }}>{activeDoc.title}</h3>
              <div style={{ color: 'var(--text-soft)', fontSize: '0.82rem' }}>{activeDoc.subtitle}</div>
            </div>
            <a href={`/${activeDoc.slug}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
              Open Public Page (/{activeDoc.slug})
            </a>
          </div>

          {activeDoc.sections.map((sec) => (
            <div key={sec.heading}>
              <h4 style={{ fontSize: '1.02rem', color: '#be123c', marginBottom: 6 }}>{sec.heading}</h4>
              {sec.paragraphs.map((p, idx) => (
                <p key={idx} style={{ whiteSpace: 'pre-line', color: 'var(--text-muted)', marginBottom: 8 }}>
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
