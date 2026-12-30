import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Heart,
  Compass,
  Video,
  Shuffle,
  MessageCircle,
  Crown,
  User,
  LogOut,
  Bell,
  ShieldCheck,
  LifeBuoy,
  Download,
  ChevronDown,
  Megaphone
} from 'lucide-react';
import { apiRequest, getToken, setToken, getWsUrl } from './api.js';
import { enablePushNotifications } from './push.js';
import { initNativePurchases } from './iap.js';
import AuthView from './components/AuthView.jsx';
import DiscoverView from './components/DiscoverView.jsx';
import CookieBanner from './components/CookieBanner.jsx';

// Route-level code splitting for sub-1s mobile initial load
const VideoDatingView = lazy(() => import('./components/VideoDatingView.jsx'));
const ChatView = lazy(() => import('./components/ChatView.jsx'));
const StoreBillingView = lazy(() => import('./components/StoreBillingView.jsx'));
const ProfileView = lazy(() => import('./components/ProfileView.jsx'));
const SupportView = lazy(() => import('./components/SupportView.jsx'));
const LegalView = lazy(() => import('./components/LegalView.jsx'));
const AdminView = lazy(() => import('./components/AdminView.jsx'));

export default function App() {
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState(() => {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const valid = ['discover', 'video', 'chat', 'store', 'profile', 'support', 'legal', 'admin'];
    if (parts[0] === 'u' && parts[2] && valid.includes(parts[2])) return parts[2];
    return 'discover';
  });
  const [chatPartner, setChatPartner] = useState(null);
  const [toast, setToast] = useState('');
  const [incomingMessage, setIncomingMessage] = useState(null);
  const [incomingVideoRequest, setIncomingVideoRequest] = useState(null);
  const [pendingDirectSession, setPendingDirectSession] = useState(null);
  const [openRandomTrigger, setOpenRandomTrigger] = useState(0);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [adminMenuOpen, setAdminMenuOpen] = useState(true);
  const [adminSection, setAdminSection] = useState('profits');
  const [lang, setLang] = useState(() => localStorage.getItem('talkdate_lang') || 'en');
  const [liveBroadcast, setLiveBroadcast] = useState(null);
  const [broadcastDismissed, setBroadcastDismissed] = useState(false);

  const T = lang === 'fr'
    ? { discover: 'Découvrir', video: 'Vidéo', chat: 'Messages', store: 'Forfaits', profile: 'Profil' }
    : { discover: 'Discover', video: 'Video', chat: 'Chat', store: 'Plans', profile: 'Profile' };

  function toggleLang() {
    const next = lang === 'en' ? 'fr' : 'en';
    setLang(next);
    localStorage.setItem('talkdate_lang', next);
    showToast(next === 'fr' ? '🇨🇦 Langue changée en Français (FR)' : '🇨🇦 Language switched to English (EN)');
  }
  const [pushEnabled, setPushEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  async function handleEnablePush() {
    try {
      const msg = await enablePushNotifications();
      setPushEnabled(true);
      showToast(msg);
    } catch (err) {
      showToast(err.message);
    }
  }

  const wsRef = useRef(null);
  const wsListenersRef = useRef(new Set());
  const toastTimer = useRef(null);

  function subscribeWs(listener) {
    wsListenersRef.current.add(listener);
    return () => wsListenersRef.current.delete(listener);
  }

  function sendVideoDateRequest(targetUserId, eventId = null) {
    if (!wsRef.current || wsRef.current.readyState !== 1) {
      showToast('Reconnecting... try again in a second.');
      return;
    }
    wsRef.current.send(JSON.stringify({ type: 'video_date_request', targetUserId, eventId }));
  }

  function respondVideoDateRequest(accepted) {
    if (!incomingVideoRequest) return;
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(
        JSON.stringify({
          type: 'video_date_response',
          fromUserId: incomingVideoRequest.fromUser.id,
          eventId: incomingVideoRequest.eventId,
          accepted
        })
      );
    }
    setIncomingVideoRequest(null);
  }

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 4200);
  }

  useEffect(() => {
    (async () => {
      const startedAt = Date.now();
      try {
        const cfg = await apiRequest('/api/config');
        setConfig(cfg);
      } catch {
        // ignore
      }
      const token = getToken();
      if (token) {
        try {
          const me = await apiRequest('/api/auth/me');
          setUser(me.user);
          const params = new URLSearchParams(window.location.search);
          const stripeSessionId = params.get('stripe_session_id');
          if (stripeSessionId) {
            try {
              const verified = await apiRequest('/api/billing/verify-stripe-session', {
                method: 'POST',
                body: JSON.stringify({ sessionId: stripeSessionId })
              });
              setUser(verified.user);
              showToast('Stripe CAD payment confirmed! Your receipt is ready in Plans & Receipts.');
            } catch (err) {
              showToast(err.message);
            }
            window.history.replaceState({}, '', window.location.pathname);
          }
        } catch {
          setToken('');
        }
      }
      const elapsed = Date.now() - startedAt;
      if (elapsed < 650) {
        await new Promise((r) => setTimeout(r, 650 - elapsed));
      }
      setCheckingAuth(false);
    })();
  }, []);

  // Reflect the signed-in user's UUID and active tab in the browser URL (/u/<uuid>/<tab>)
  useEffect(() => {
    if (typeof window === 'undefined' || window.Capacitor?.isNativePlatform?.()) return;
    if (user?.id) {
      const targetPath = `/u/${encodeURIComponent(user.id)}/${tab}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath);
      }
    } else if (!checkingAuth && window.location.pathname.startsWith('/u/')) {
      window.history.replaceState({}, '', '/');
    }
  }, [user?.id, tab, checkingAuth]);

  useEffect(() => {
    if (!user) return;
    initNativePurchases(user.id).catch(() => {});
    const token = getToken();
    if (!token) return;

    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'auth', token }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'chat_message') {
          setIncomingMessage(data.message);
        } else if (data.type === 'admin_broadcast') {
          setLiveBroadcast(data.broadcast || null);
          setBroadcastDismissed(false);
        } else if (data.type === 'incoming_video_date_request') {
          setIncomingVideoRequest(data);
        } else if (data.type === 'video_date_request_status') {
          if (data.status === 'sent') {
            showToast(`📹 Video Date Request sent to @${data.targetScreenName}! Waiting for them to accept...`);
          } else if (data.message) {
            showToast(data.message);
          }
        } else if (data.type === 'direct_video_date_started') {
          setIncomingVideoRequest(null);
          setPendingDirectSession(data);
          setTab('video');
          for (const listener of wsListenersRef.current) {
            listener(data);
          }
        } else {
          for (const listener of wsListenersRef.current) {
            listener(data);
          }
        }
      } catch {
        // ignore
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [user?.id]);

  function handleAuthSuccess(token, loggedInUser) {
    setToken(token);
    setUser(loggedInUser);
    setTab('discover');
  }

  function handleLogout() {
    setToken('');
    setUser(null);
    setTab('discover');
  }

  function openChatWith(partner) {
    setChatPartner(partner);
    setTab('chat');
  }

  if (checkingAuth) {
    return (
      <div className="splash-screen">
        <div className="splash-card">
          <div className="splash-logo">
            <Heart size={40} fill="#ffffff" color="#ffffff" />
          </div>
          <h1 className="serif" style={{ fontSize: '2.15rem', marginTop: 18 }}>
            TalkDate
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 4 }}>
            Real Connections • Matrix Matching • Live Video
          </p>
          <div className="splash-progress">
            <div className="splash-progress-fill" />
          </div>
          <div style={{ marginTop: 14, fontSize: '0.78rem', color: 'var(--text-soft)', fontWeight: 600 }}>
            Preparing your matches &amp; live video rooms...
          </div>
        </div>
        <div className="splash-footer">
          &copy; {new Date().getFullYear()} <strong>Sarg Tech Group</strong> • 19+ Adults Only
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthView config={config} onAuthSuccess={handleAuthSuccess} showToast={showToast} />
        {incomingVideoRequest && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <span className="badge badge-rose" style={{ marginBottom: 12 }}>
              <Video size={13} /> INCOMING VIDEO DATE REQUEST
            </span>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <img
                src={
                  incomingVideoRequest.fromUser?.photos?.[0] ||
                  'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80'
                }
                alt={incomingVideoRequest.fromUser?.screenName}
                style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover', border: '3px solid #e11d48' }}
              />
            </div>
            <h3 style={{ fontSize: '1.45rem', marginBottom: 4 }}>
              @{incomingVideoRequest.fromUser?.screenName}, {incomingVideoRequest.fromUser?.age}
            </h3>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 10 }}>
              {incomingVideoRequest.fromUser?.location} •{' '}
              <strong style={{ color: '#e11d48' }}>
                {incomingVideoRequest.matchPotential?.overall || 80}% Match Potential
              </strong>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 20 }}>
              wants to start a face-to-face Video Date with you right now!
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => respondVideoDateRequest(false)}>
                Decline
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => respondVideoDateRequest(true)}>
                <Video size={15} /> Accept Video Date
              </button>
            </div>
          </div>
        </div>
      )}

      <CookieBanner />
      {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  const navItems = [
    { id: 'discover', label: 'Discover Matches', icon: Compass },
    { id: 'video', label: 'Video Dating Events', icon: Video, live: true },
    ...(config?.featureFlags?.randomVideoRoulette !== false
      ? [{ id: 'random-video', label: 'Random Video', icon: Shuffle, live: true }]
      : []),
    { id: 'chat', label: 'Messages', icon: MessageCircle },
    { id: 'store', label: 'Plans, Tokens & Receipts', icon: Crown },
    { id: 'profile', label: 'My Profile & Matrix', icon: User },
    { id: 'support', label: 'Help, FAQ & Support', icon: LifeBuoy },
    { id: 'legal', label: 'Download App & 19+ Terms', icon: Download },
    ...(user.isAdmin ? [{ id: 'admin', label: 'Admin Dashboard', icon: ShieldCheck }] : [])
  ];

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setTab('discover')}>
          <div className="brand-icon">
            <Heart size={20} fill="#fff" color="#fff" />
          </div>
          <div>
            <div className="serif" style={{ lineHeight: 1.1 }}>DateFinder</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-soft)', fontWeight: 600 }}>
              Matrix &amp; Live Video Dating
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            if (item.id === 'admin') {
              return (
                <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button
                    className={`nav-item ${tab === 'admin' ? 'active' : ''}`}
                    onClick={() => {
                      setTab('admin');
                      setAdminMenuOpen((v) => !v);
                    }}
                  >
                    <Icon size={18} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    <ChevronDown
                      size={15}
                      style={{
                        transform: adminMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.25s ease'
                      }}
                    />
                  </button>
                  <div
                    style={{
                      maxHeight: adminMenuOpen ? 220 : 0,
                      opacity: adminMenuOpen ? 1 : 0,
                      overflow: 'hidden',
                      transition: 'max-height 0.28s ease, opacity 0.22s ease',
                      paddingLeft: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}
                  >
                    {[
                      { id: 'marketing', label: 'Marketing Campaigns', icon: Megaphone },
                      { id: 'flags', label: 'Feature Flags', icon: ShieldCheck },
                      { id: 'profits', label: 'Profits & Sponsors', icon: Crown },
                      { id: 'rooms', label: 'Rooms & 7-Day Video', icon: Video }
                    ].map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = tab === 'admin' && adminSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          className={`nav-item ${isSubActive ? 'active' : ''}`}
                          style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                          onClick={() => {
                            setTab('admin');
                            setAdminSection(sub.id);
                          }}
                        >
                          <SubIcon size={15} />
                          <span style={{ flex: 1 }}>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }
            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id || (item.id === 'random-video' && tab === 'video' && openRandomTrigger > 0) ? 'active' : ''}`}
                onClick={() => {
                  if (item.id === 'random-video') {
                    setTab('video');
                    setOpenRandomTrigger((n) => n + 1);
                  } else {
                    setTab(item.id);
                  }
                }}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.live && <span className="live-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={user.photos?.[0] || 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=160&q=80'}
              alt={user.screenName}
              style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                @{user.screenName}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>{user.location}</div>
            </div>
          </div>

          <div
            onClick={() => setTab('store')}
            style={{
              cursor: 'pointer',
              background: '#ffffff',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '8px 10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.82rem'
            }}
          >
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>🪙 Token Wallet</span>
            <strong style={{ color: '#b45309' }}>{user.tokenBalance ?? 0} Tokens</strong>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${pushEnabled ? 'btn-secondary' : 'btn-primary'}`}
            style={{ width: '100%' }}
            onClick={handleEnablePush}
          >
            <Bell size={14} /> {pushEnabled ? 'Push Alerts On' : 'Enable Push Alerts'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className={`badge ${user.subscription?.active ? 'badge-gold' : 'badge-rose'}`}>
              {user.subscription?.active ? 'CAD Member ★' : 'Free Preview'}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Sign Out">
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        {/* Mobile Top Bar (Clean & Compact) */}
        <header className="mobile-topbar">
          <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setTab('discover')}>
            <div className="brand-icon" style={{ width: 32, height: 32 }}>
              <Heart size={15} fill="#fff" color="#fff" />
            </div>
            <span className="serif" style={{ fontSize: '1.15rem' }}>TalkDate</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {config?.featureFlags?.bilingualEnFr && (
              <button
                className="btn btn-ghost btn-sm"
                style={{ padding: '4px 8px', fontSize: '0.74rem', fontWeight: 800 }}
                onClick={toggleLang}
                title="Switch English / Français"
              >
                {lang === 'en' ? 'FR' : 'EN'}
              </button>
            )}
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '6px 10px', fontSize: '0.76rem' }}
              onClick={() => setTab('store')}
            >
              🪙 {user.tokenBalance ?? 0}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              style={{ padding: 6 }}
              onClick={() => setTab('legal')}
              title="Download App & 18+ Terms"
            >
              <Download size={17} />
            </button>
            <button
              className="btn btn-ghost btn-sm"
              style={{ padding: 6 }}
              onClick={() => setTab('support')}
              title="Help, FAQ & Support"
            >
              <LifeBuoy size={17} />
            </button>
            {user.isAdmin && (
              <button
                className="btn btn-gold btn-sm"
                style={{ padding: '6px 10px', fontSize: '0.74rem' }}
                onClick={() => setTab('admin')}
              >
                Admin
              </button>
            )}
            <button className="btn btn-ghost btn-sm" style={{ padding: 6 }} onClick={handleLogout} title="Sign Out">
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Native-Style Mobile Bottom Tab Bar */}
        <nav className="mobile-bottom-nav">
          {[
            { id: 'discover', label: T.discover, icon: Compass },
            { id: 'video', label: T.video, icon: Video },
            { id: 'chat', label: T.chat, icon: MessageCircle },
            { id: 'store', label: T.store, icon: Crown },
            { id: 'profile', label: T.profile, icon: User }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`mobile-bottom-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="main-container">
          {/* #25 Live Admin Broadcast Banner */}
          {config?.featureFlags?.adminBroadcastBanner !== false && !broadcastDismissed && (liveBroadcast || config?.activeBroadcast) && (
            <div
              className="card"
              style={{
                marginBottom: 16,
                padding: '10px 16px',
                background: 'linear-gradient(135deg, #be123c, #e11d48)',
                color: '#fff',
                border: 'none',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10
              }}
            >
              <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                📢 {(liveBroadcast || config?.activeBroadcast)?.message}
              </span>
              <button
                type="button"
                onClick={() => setBroadcastDismissed(true)}
                style={{ color: '#fff', fontWeight: 800, fontSize: '0.85rem' }}
              >
                ✕
              </button>
            </div>
          )}
          {tab === 'discover' && (
            <DiscoverView
              user={user}
              config={config}
              onUserUpdate={setUser}
              onGoToStore={() => setTab('store')}
              onGoToProfile={() => setTab('profile')}
              onOpenChat={openChatWith}
              onRequestVideoDate={sendVideoDateRequest}
              showToast={showToast}
            />
          )}
          <Suspense fallback={<div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>Loading...</div>}>
          {tab === 'video' && (
            <VideoDatingView
              user={user}
              config={config}
              wsRef={wsRef}
              subscribeWs={subscribeWs}
              onRequestVideoDate={sendVideoDateRequest}
              pendingDirectSession={pendingDirectSession}
              onConsumeDirectSession={() => setPendingDirectSession(null)}
              openRandomTrigger={openRandomTrigger}
              onConsumeRandomTrigger={() => setOpenRandomTrigger(0)}
              onOpenChat={openChatWith}
              onGoToStore={() => setTab('store')}
              showToast={showToast}
            />
          )}
          {tab === 'chat' && (
            <ChatView
              user={user}
              config={config}
              initialPartner={chatPartner}
              incomingMessage={incomingMessage}
              wsRef={wsRef}
              subscribeWs={subscribeWs}
              onRequestVideoDate={sendVideoDateRequest}
              onGoToStore={() => setTab('store')}
              onUserUpdate={setUser}
              showToast={showToast}
            />
          )}
          {tab === 'store' && (
            <StoreBillingView
              user={user}
              config={config}
              onUserUpdate={setUser}
              showToast={showToast}
            />
          )}
          {tab === 'profile' && (
            <ProfileView
              user={user}
              config={config}
              onUserUpdate={setUser}
              onAccountDeleted={handleLogout}
              showToast={showToast}
            />
          )}
          {tab === 'support' && <SupportView user={user} config={config} showToast={showToast} />}
          {tab === 'legal' && (
            <LegalView
              initialTab="download"
              deferredPrompt={deferredPrompt}
              onInstallPwa={handleInstallPwa}
              showToast={showToast}
            />
          )}
          {tab === 'admin' && user.isAdmin && (
            <AdminView
              initialSection={adminSection}
              wsRef={wsRef}
              subscribeWs={subscribeWs}
              onFlagsUpdated={(flags) => setConfig((prev) => ({ ...(prev || {}), featureFlags: flags }))}
              showToast={showToast}
            />
          )}
          </Suspense>

          <footer
            style={{
              marginTop: 48,
              paddingTop: 20,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              textAlign: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-soft)'
            }}
          >
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
              <a href="/terms" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Terms of Service (19+)
              </a>
              <a href="/payment-terms" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Payment &amp; Token Terms
              </a>
              <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Privacy Policy
              </a>
              <a href="/cookies" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Cookie Policy
              </a>
              <a href="/community-guidelines" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
                Community Guidelines
              </a>
              <button
                type="button"
                onClick={() => setTab('support')}
                style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.8rem' }}
              >
                Help &amp; FAQ
              </button>
              <button
                type="button"
                onClick={() => setTab('legal')}
                style={{ color: '#e11d48', fontWeight: 700, fontSize: '0.8rem' }}
              >
                Download App (Android &amp; iOS)
              </button>
            </div>
            <div>
              &copy; {new Date().getFullYear()} <strong>Sarg Tech Group</strong>. All rights reserved. • TalkDate v{import.meta.env?.VITE_APP_VERSION || '1.0.0'} • Strictly 19+ Adults Only.
            </div>
          </footer>
        </main>
      </div>

      {incomingVideoRequest && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <span className="badge badge-rose" style={{ marginBottom: 12 }}>
              <Video size={13} /> INCOMING VIDEO DATE REQUEST
            </span>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <img
                src={
                  incomingVideoRequest.fromUser?.photos?.[0] ||
                  'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80'
                }
                alt={incomingVideoRequest.fromUser?.screenName}
                style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover', border: '3px solid #e11d48' }}
              />
            </div>
            <h3 style={{ fontSize: '1.45rem', marginBottom: 4 }}>
              @{incomingVideoRequest.fromUser?.screenName}, {incomingVideoRequest.fromUser?.age}
            </h3>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 10 }}>
              {incomingVideoRequest.fromUser?.location} •{' '}
              <strong style={{ color: '#e11d48' }}>
                {incomingVideoRequest.matchPotential?.overall || 80}% Match Potential
              </strong>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 20 }}>
              wants to start a face-to-face Video Date with you right now!
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => respondVideoDateRequest(false)}>
                Decline
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => respondVideoDateRequest(true)}>
                <Video size={15} /> Accept Video Date
              </button>
            </div>
          </div>
        </div>
      )}

      <CookieBanner />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
