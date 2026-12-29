import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  DollarSign,
  Coins,
  Database,
  Ban,
  CheckCircle2,
  RefreshCw,
  Video,
  Globe,
  Scale,
  FileWarning,
  Gift,
  Eye,
  Printer,
  X,
  Sliders,
  ChevronDown,
  Megaphone
} from 'lucide-react';
import { apiRequest, getApiBase } from '../api.js';

export default function AdminView({ initialSection = 'profits', wsRef, subscribeWs, onFlagsUpdated, showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState(initialSection || 'profits');

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);
  const [flagFilter, setFlagFilter] = useState('ALL');
  const [grantUser, setGrantUser] = useState(null);
  const [grantTokens, setGrantTokens] = useState(100);
  const [grantPlanId, setGrantPlanId] = useState('');
  const [dossier, setDossier] = useState(null);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [broadcastInput, setBroadcastInput] = useState('');
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoTokens, setNewPromoTokens] = useState(50);
  const [newPromoCreator, setNewPromoCreator] = useState('');
  const [dripSubject, setDripSubject] = useState('🔥 Tonight’s Live TalkDate Video Mixer!');
  // #46 Sponsored Date Spots + #48 In-Person Mixers Admin forms
  const [spotCity, setSpotCity] = useState('Toronto, ON');
  const [spotVenue, setSpotVenue] = useState('');
  const [spotOffer, setSpotOffer] = useState('10% Off First Date with code TALKDATE10');
  const [spotFee, setSpotFee] = useState(299);
  const [mixTitle, setMixTitle] = useState('');
  const [mixCity, setMixCity] = useState('Toronto, ON');
  const [mixVenue, setMixVenue] = useState('');
  const [mixPrice, setMixPrice] = useState(35);

  // 1-Click Marketing Campaign Engine state
  const [campCity, setCampCity] = useState('Toronto, ON');
  const [campTheme, setCampTheme] = useState('Dog Lovers & Foodies Live Video Speed-Dating');
  const [campTime, setCampTime] = useState('This Thursday at 8:00 PM EST');
  const [campPromo, setCampPromo] = useState('');
  const [campTokens, setCampTokens] = useState(50);
  const [launchingCamp, setLaunchingCamp] = useState(false);
  const [marketingDrawerOpen, setMarketingDrawerOpen] = useState(false);

  async function handleLaunchMarketingCampaign(e) {
    e.preventDefault();
    setLaunchingCamp(true);
    try {
      const res = await apiRequest('/api/admin/marketing/launch', {
        method: 'POST',
        body: JSON.stringify({
          city: campCity,
          theme: campTheme,
          eventTime: campTime,
          promoCode: campPromo,
          bonusTokens: campTokens,
          sendBroadcast: true,
          sendPush: true,
          sendEmails: true
        })
      });
      const c = res.campaign;
      setCampPromo('');
      showToast(`1-Click Campaign launched! Code ${c.promoCode} created, Live Banner pushed, ${c.stats.pushSentCount} push & ${c.stats.emailsSentCount} emails sent.`);
      loadOverview();
    } catch (err) {
      showToast(err.message);
    } finally {
      setLaunchingCamp(false);
    }
  }

  async function handleOpenQrFlyer(campId) {
    try {
      const token = localStorage.getItem('datefinder_token');
      const base = getApiBase();
      const resp = await fetch(`${base}/api/admin/marketing/flyer/${campId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const html = await resp.text();
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
      } else {
        showToast('Please allow pop-ups to open the printable QR flyer.');
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  function copyMarketingText(label, text) {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(`Copied ${label} to clipboard!`);
  }

  async function handleAddSponsoredSpot(e) {
    e.preventDefault();
    if (!spotVenue.trim()) return;
    try {
      await apiRequest('/api/admin/sponsored-spots', {
        method: 'POST',
        body: JSON.stringify({ city: spotCity, venueName: spotVenue, offer: spotOffer, monthlyFeeCad: spotFee })
      });
      setSpotVenue('');
      showToast('🍽️ Sponsored Partner Date-Spot added!');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSponsorVideoEvent(evt) {
    const sponsorName = window.prompt(`Enter Brand Sponsor Name for "${evt.title}" (leave blank to remove):`, evt.sponsorName || '');
    if (sponsorName === null) return;
    const sponsorFeeCad = sponsorName ? Number(window.prompt('Flat Sponsorship Fee (CAD):', String(evt.sponsorFeeCad || 500)) || 0) : 0;
    try {
      await apiRequest(`/api/admin/events/${evt.id}/sponsor`, {
        method: 'POST',
        body: JSON.stringify({ sponsorName, sponsorFeeCad })
      });
      showToast(sponsorName ? `🤝 Sponsored by ${sponsorName} ($${sponsorFeeCad} CAD)!` : 'Event sponsor cleared.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleCreateInPersonMixer(e) {
    e.preventDefault();
    if (!mixTitle.trim() || !mixVenue.trim()) return;
    try {
      await apiRequest('/api/in-person-mixers', {
        method: 'POST',
        body: JSON.stringify({ title: mixTitle, city: mixCity, venue: mixVenue, priceCad: mixPrice })
      });
      setMixTitle('');
      setMixVenue('');
      showToast('🥂 Live In-Person Singles Mixer published!');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  // Invisible Admin Stealth Monitoring state (Zero notice, NOT in user list)
  const [liveRooms, setLiveRooms] = useState([]);
  const [stealthEvent, setStealthEvent] = useState(null);
  const [stealthState, setStealthState] = useState(null); // { eventId, lobbyUsers, liveRooms }
  const [stealthRoomId, setStealthRoomId] = useState(null);
  const [stealthFrames, setStealthFrames] = useState({}); // screenName -> { frame, at }
  const [stealthChat, setStealthChat] = useState([]);

  function sendAdminWs(payload) {
    if (wsRef?.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }

  async function loadLiveRooms() {
    try {
      const res = await apiRequest('/api/admin/live-rooms');
      setLiveRooms(res.liveRooms || []);
    } catch {
      // ignore
    }
  }

  function enterStealthEvent(evt) {
    setStealthEvent(evt);
    setStealthRoomId(null);
    setStealthFrames({});
    setStealthChat([]);
    sendAdminWs({ type: 'admin_stealth_join_event', eventId: evt.id });
    showToast(`🕵️ Silently entered "${evt.title}" (Invisible — not in user list, zero notice).`);
  }

  function watchStealthRoom(roomId) {
    setStealthRoomId(roomId);
    setStealthFrames({});
    setStealthChat([]);
    sendAdminWs({ type: 'admin_stealth_watch_room', roomId });
    showToast(`👁️ Silently monitoring room ${roomId} (Invisible mode).`);
  }

  function exitStealth() {
    sendAdminWs({ type: 'admin_stealth_leave' });
    setStealthEvent(null);
    setStealthState(null);
    setStealthRoomId(null);
    setStealthFrames({});
    setStealthChat([]);
  }

  async function handlePurgeRecording(recordingId) {
    try {
      await apiRequest(`/api/admin/video-recordings/${recordingId}`, { method: 'DELETE' });
      showToast('Temporary 7-day review video purged.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSendBroadcast(clear = false) {
    try {
      await apiRequest('/api/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({ message: broadcastInput, clear })
      });
      if (!clear) setBroadcastInput('');
      showToast(clear ? 'Broadcast banner cleared.' : '📢 Live Broadcast sent to all online users!');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleCreatePromo(e) {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    try {
      await apiRequest('/api/admin/promo-codes', {
        method: 'POST',
        body: JSON.stringify({ code: newPromoCode, bonusTokens: newPromoTokens, creatorName: newPromoCreator || 'Creator' })
      });
      setNewPromoCode('');
      setNewPromoCreator('');
      showToast('🎟️ Creator Promo Code created!');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSendDripEmail() {
    try {
      const res = await apiRequest('/api/admin/send-drip', {
        method: 'POST',
        body: JSON.stringify({ subject: dripSubject })
      });
      showToast(`📧 CASL Drip Email sent to ${res.sentCount} opted-in members!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleApproveAmbassador(id, approved) {
    try {
      await apiRequest(`/api/admin/ambassador/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ approved })
      });
      showToast(approved ? '🏙️ City Ambassador approved (15% host rev-share active)!' : 'Application declined.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggleHoldRecording(rec) {
    const nextHeld = !rec.heldForEvidence;
    let reason = '';
    if (nextHeld) {
      reason = window.prompt('Enter Legal Hold reason (e.g. "Improper conduct proof"):', rec.holdReason || 'Preserved as safety evidence') || 'Preserved as safety evidence';
    }
    try {
      await apiRequest(`/api/admin/video-recordings/${rec.id}/hold`, {
        method: 'POST',
        body: JSON.stringify({ held: nextHeld, reason })
      });
      showToast(nextHeld ? '🔒 Recording placed on Legal Hold — protected from 7-day auto-delete!' : '🔓 Legal Hold released.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDownloadRecording(rec) {
    try {
      const token = localStorage.getItem('datefinder_token');
      const base = getApiBase();
      const resp = await fetch(`${base}/api/admin/video-recordings/${rec.id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!resp.ok) throw new Error('Could not download evidence file.');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TalkDate-Evidence-${rec.id}.html`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`⬇️ Downloaded TalkDate-Evidence-${rec.id}.html`);
    } catch (err) {
      showToast(err.message);
    }
  }

  useEffect(() => {
    if (!subscribeWs) return;
    const unsub = subscribeWs((msg) => {
      if (msg.type === 'admin_stealth_state') {
        setStealthState({ eventId: msg.eventId, lobbyUsers: msg.lobbyUsers || [], liveRooms: msg.liveRooms || [] });
      }
      if (msg.type === 'admin_stealth_room_state') {
        setStealthChat(msg.chatTranscript || []);
        const initFrames = {};
        for (const s of msg.snapshots || []) {
          initFrames[s.by || 'Member'] = { frame: s.frame, at: s.at };
        }
        setStealthFrames(initFrames);
      }
      if (msg.type === 'admin_stealth_feed') {
        if (msg.kind === 'video' && msg.frame) {
          const handle = `@${msg.fromScreenName || 'Member'}`;
          setStealthFrames((prev) => ({ ...prev, [handle]: { frame: msg.frame, at: msg.at } }));
        } else if (msg.kind === 'chat' && msg.message) {
          setStealthChat((prev) => [
            ...prev,
            { from: `@${msg.message.fromScreenName}`, text: msg.message.text, at: msg.message.createdAt }
          ]);
        }
      }
    });
    return () => {
      unsub?.();
      sendAdminWs({ type: 'admin_stealth_leave' });
    };
  }, [subscribeWs]);

  async function openMemberDossier(userIdOrHandle) {
    if (!userIdOrHandle) return;
    setLoadingDossier(true);
    try {
      const clean = encodeURIComponent(String(userIdOrHandle).replace(/^@/, ''));
      const res = await apiRequest(`/api/admin/users/${clean}/activity`);
      setDossier(res);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoadingDossier(false);
    }
  }

  async function loadOverview() {
    setLoading(true);
    try {
      const res = await apiRequest('/api/admin/overview');
      setData(res);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
    loadLiveRooms();
  }, []);

  async function toggleSuspend(member) {
    try {
      await apiRequest(`/api/admin/users/${member.id}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ suspended: !member.suspended })
      });
      showToast(!member.suspended ? `Suspended @${member.screenName}` : `Restored @${member.screenName}`);
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleIpBan(ip, banned = true) {
    try {
      await apiRequest('/api/admin/ip-ban', {
        method: 'POST',
        body: JSON.stringify({ ip, banned, reason: 'Suspended by Site Admin' })
      });
      showToast(banned ? `IP ${ip} banned!` : `IP ${ip} unbanned.`);
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleGrantSubmit(e) {
    e.preventDefault();
    if (!grantUser) return;
    try {
      await apiRequest(`/api/admin/users/${grantUser.id}/grant`, {
        method: 'POST',
        body: JSON.stringify({ addTokens: Number(grantTokens) || 0, grantPlanId })
      });
      showToast(`Updated tokens/plan for @${grantUser.screenName}!`);
      setGrantUser(null);
      setGrantPlanId('');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggleFlag(key, nextVal) {
    try {
      const res = await apiRequest('/api/admin/feature-flags', {
        method: 'POST',
        body: JSON.stringify({ flags: { [key]: nextVal } })
      });
      setData((prev) => ({ ...prev, featureFlags: res.featureFlags }));
      onFlagsUpdated?.(res.featureFlags);
      showToast(`${key} ${nextVal ? 'ACTIVATED (Live)' : 'DEACTIVATED (Hidden)'}!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleCleanLaunchPreset() {
    try {
      const res = await apiRequest('/api/admin/feature-flags', {
        method: 'POST',
        body: JSON.stringify({ preset: 'clean_launch' })
      });
      setData((prev) => ({ ...prev, featureFlags: res.featureFlags }));
      onFlagsUpdated?.(res.featureFlags);
      showToast('Clean Launch Mode activated! 8 core Day-1 features LIVE for a clean luxury experience.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBulkFlags(enabled) {
    const all = {};
    for (const f of data?.featureFlagCatalog || []) all[f.key] = enabled;
    try {
      const res = await apiRequest('/api/admin/feature-flags', {
        method: 'POST',
        body: JSON.stringify({ flags: all })
      });
      setData((prev) => ({ ...prev, featureFlags: res.featureFlags }));
      onFlagsUpdated?.(res.featureFlags);
      showToast(enabled ? 'All 20 features ACTIVATED!' : 'All 20 beta features DEACTIVATED!');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleGoldApprove(memberId, approved) {
    try {
      await apiRequest(`/api/admin/users/${memberId}/gold-verify`, {
        method: 'POST',
        body: JSON.stringify({ approved })
      });
      showToast(approved ? 'Gold ID Verification APPROVED!' : 'Gold ID Verification rejected.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggleRoom(evt) {
    const closing = evt.status !== 'CLOSED';
    try {
      await apiRequest(`/api/admin/events/${evt.id}/close`, {
        method: 'POST',
        body: JSON.stringify({ closed: closing })
      });
      showToast(closing ? `Closed room "${evt.title}"` : `Reopened "${evt.title}"`);
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleIssueStatus(issueId, status) {
    try {
      await apiRequest(`/api/admin/issues/${issueId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status, adminNote: `Marked ${status} by Site Admin` })
      });
      showToast(`Issue marked ${status}.`);
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDisputeResolve(disputeId, decision) {
    try {
      await apiRequest(`/api/admin/disputes/${disputeId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, adminNote: `Dispute ${decision} by Site Admin` })
      });
      showToast(decision === 'Approved' ? 'Dispute approved & user/IP restored!' : 'Dispute denied.');
      loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  if (loading && !data) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
        Loading Private Admin Command Center...
      </div>
    );
  }
  if (!data) return null;

  const {
    stats,
    members,
    events = [],
    featureFlags = {},
    featureFlagCatalog = [],
    promoCodes = [],
    ambassadorApplications = [],
    sponsoredDateSpots = [],
    inPersonMixers = [],
    marketingCampaigns = [],
    activeBroadcast = null,
    flaggedMessages = [],
    issues = [],
    disputes = [],
    bannedIps = [],
    videoRecordings = [],
    monthlyProfits = [],
    profitPerUser = [],
    profitPerEmojiPack = [],
    productionReadiness = {},
    storageMode
  } = data;

  const filteredFlags =
    flagFilter === 'ALL'
      ? flaggedMessages
      : flaggedMessages.filter((f) => f.category === flagFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span className="badge badge-rose">PRIVATE SITE ADMIN COMMAND CENTER</span>
            <span className={`badge ${storageMode === 'azure-cosmos-mongodb' ? 'badge-emerald' : 'badge-gold'}`}>
              <Database size={12} />{' '}
              {storageMode === 'azure-cosmos-mongodb' ? 'Azure Cosmos DB (MongoDB)' : 'Local JSON Fallback'}
            </span>
            <span className={`badge ${productionReadiness.stripeEnabled ? 'badge-emerald' : 'badge-gold'}`}>
              Stripe: {productionReadiness.stripeEnabled ? 'Live (Apple/Google Pay Ready)' : 'Test Mode'}
            </span>
            <span className={`badge ${productionReadiness.turnConfigured ? 'badge-emerald' : 'badge-gold'}`}>
              TURN Video: {productionReadiness.turnConfigured ? 'Production' : 'OpenRelay'}
            </span>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="badge badge-purple" style={{ textDecoration: 'none' }}>
              SEO Sitemap ({productionReadiness.seoPagesCount || 26} Pages)
            </a>
          </div>
          <h2 style={{ fontSize: '1.9rem' }}>TalkDate Administration</h2>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadOverview}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', fontWeight: 700 }}>TOTAL REVENUE</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669' }}>${stats.totalRevenueCad.toFixed(2)}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>CAD • {stats.totalTokensSpent} tokens spent</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', fontWeight: 700 }}>MEMBERS</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800 }}>{stats.totalMembers}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{stats.activeSubscribers} active • {stats.suspendedMembers} banned</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', fontWeight: 700 }}>BANNED IPs</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#be123c' }}>{stats.bannedIpCount}</div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{stats.totalAiFlags} AI flags logged</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', fontWeight: 700 }}>ISSUES &amp; DISPUTES</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#d97706' }}>
            {stats.openIssues} / {stats.pendingDisputes}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Open issues / Pending disputes</div>
        </div>
      </div>

      {/* Marketing Slide-Down Drawer Under Admin Dashboard */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          borderColor: marketingDrawerOpen ? '#fda4af' : 'var(--border)',
          background: 'linear-gradient(135deg, #fff1f2, #ffffff 60%, #fffbeb)'
        }}
      >
        <button
          type="button"
          onClick={() => setMarketingDrawerOpen((v) => !v)}
          style={{
            width: '100%',
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Megaphone size={18} color="#e11d48" />
            <strong style={{ fontSize: '1rem', color: 'var(--text)' }}>Marketing &amp; 1-Click Campaign Drawer</strong>
            <span className="badge badge-rose">{marketingCampaigns.length} Launched</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {marketingDrawerOpen ? 'Click to slide up' : 'Click to slide down 1-click promo launcher, QR flyers & social scripts'}
            </span>
          </div>
          <ChevronDown
            size={18}
            color="#be123c"
            style={{
              transform: marketingDrawerOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.28s ease'
            }}
          />
        </button>

        <div
          style={{
            maxHeight: marketingDrawerOpen ? 1200 : 0,
            opacity: marketingDrawerOpen ? 1 : 0,
            overflow: 'hidden',
            transition: 'max-height 0.35s ease, opacity 0.25s ease'
          }}
        >
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid #fecdd3', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form onSubmit={handleLaunchMarketingCampaign} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Target City</label>
                  <select value={campCity} onChange={(e) => setCampCity(e.target.value)}>
                    <option value="Toronto, ON">Toronto, ON</option>
                    <option value="Vancouver, BC">Vancouver, BC</option>
                    <option value="Montreal, QC">Montreal, QC</option>
                    <option value="Calgary, AB">Calgary, AB</option>
                    <option value="Ottawa, ON">Ottawa, ON</option>
                    <option value="Edmonton, AB">Edmonton, AB</option>
                    <option value="Halifax, NS">Halifax, NS</option>
                    <option value="Winnipeg, MB">Winnipeg, MB</option>
                  </select>
                </div>
                <div className="field">
                  <label>Event Time / Hook</label>
                  <input value={campTime} onChange={(e) => setCampTime(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Promo Code (auto if blank)</label>
                  <input placeholder="e.g. TORONTO50" value={campPromo} onChange={(e) => setCampPromo(e.target.value)} />
                </div>
                <div className="field">
                  <label>Bonus Free Tokens</label>
                  <input type="number" min={10} max={500} value={campTokens} onChange={(e) => setCampTokens(Number(e.target.value))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  style={{ flex: 1, minWidth: 220 }}
                  value={campTheme}
                  onChange={(e) => setCampTheme(e.target.value)}
                  placeholder="Campaign Theme / Event Title"
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={launchingCamp}>
                  {launchingCamp ? 'Launching...' : 'Launch 1-Click Campaign'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSection('marketing');
                    setMarketingDrawerOpen(false);
                  }}
                >
                  Open Full Marketing History
                </button>
              </div>
            </form>

            {marketingCampaigns[0] && (
              <div className="soft-panel" style={{ background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <strong style={{ fontSize: '0.86rem' }}>
                    Latest Campaign: {marketingCampaigns[0].city} — {marketingCampaigns[0].promoCode} (+{marketingCampaigns[0].bonusTokens} Tokens)
                  </strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <a href={marketingCampaigns[0].landingUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      City SEO Page
                    </a>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => handleOpenQrFlyer(marketingCampaigns[0].id)}>
                      <Printer size={13} /> Print QR Flyer
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('TikTok / Reels Script', marketingCampaigns[0].assets?.tiktokScript || '')}>
                    Copy TikTok Script
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Reddit / Facebook Post', marketingCampaigns[0].assets?.redditFacebookPost || '')}>
                    Copy Reddit/FB Post
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Eventbrite Listing', marketingCampaigns[0].assets?.eventbriteListing || '')}>
                    Copy Eventbrite
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Influencer DM', marketingCampaigns[0].assets?.influencerDm || '')}>
                    Copy Influencer DM
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          { id: 'flags', label: `Feature Flags (${Object.values(featureFlags).filter(Boolean).length}/${featureFlagCatalog.length || 48})`, icon: Sliders },
          { id: 'marketing', label: `1-Click Marketing (${marketingCampaigns.length})`, icon: Globe },
          { id: 'profits', label: 'Profits & Growth Tools', icon: DollarSign },
          { id: 'members', label: `Members & Grants (${members.length})`, icon: Users },
          { id: 'rooms', label: `Rooms & 7-Day Video (${videoRecordings.length})`, icon: Video },
          { id: 'moderation', label: `Bad Messages & IP Bans (${flaggedMessages.length})`, icon: ShieldAlert },
          { id: 'issues', label: `Issues & Disputes (${issues.length + disputes.length})`, icon: Scale }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              className={`btn btn-sm ${section === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSection(t.id)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 0. LIVE FEATURE FLAGS CONTROL CENTER (20 FEATURES) */}
      {section === 'flags' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3>Feature Flags Control Center ({featureFlagCatalog.length} Features)</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Activate or deactivate any feature live across Web, Android &amp; iOS as it moves out of testing. Saved to Azure Cosmos DB.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-gold btn-sm" onClick={handleCleanLaunchPreset}>
                Clean Launch Mode (Core 8)
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => handleBulkFlags(true)}>
                Activate All {featureFlagCatalog.length}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => handleBulkFlags(false)}>
                Deactivate All
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
            {featureFlagCatalog.map((f) => {
              const isOn = Boolean(featureFlags[f.key]);
              return (
                <div
                  key={f.key}
                  className="soft-panel"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    borderColor: isOn ? '#a7f3d0' : 'var(--border)',
                    background: isOn ? '#f0fdf4' : 'var(--bg-subtle)'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <span className="badge badge-purple" style={{ fontSize: '0.66rem' }}>{f.category}</span>
                      <strong style={{ fontSize: '0.86rem' }}>{f.name}</strong>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{f.description}</div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${isOn ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handleToggleFlag(f.key, !isOn)}
                  >
                    {isOn ? 'LIVE' : 'OFF'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 0.5. 1-CLICK MARKETING CAMPAIGN ENGINE */}
      {section === 'marketing' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form
            className="card"
            onSubmit={handleLaunchMarketingCampaign}
            style={{
              background: 'linear-gradient(135deg, #fff1f2, #ffffff 55%, #fffbeb)',
              borderColor: '#fecdd3',
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div>
              <span className="badge badge-rose" style={{ marginBottom: 6 }}>FREE $0 GROWTH ENGINE</span>
              <h3 style={{ fontSize: '1.45rem' }}>1-Click Marketing Campaign Launcher</h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                One click automatically: (1) creates a tracked Promo Code, (2) pushes a Live Broadcast Banner, (3) sends Push Notifications, (4) triggers CASL Drip Emails, and (5) generates ready-to-paste TikTok, Reddit/Facebook, Eventbrite, Influencer DM, and Printable QR Café Flyer assets.
              </p>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Target City</label>
                <select value={campCity} onChange={(e) => setCampCity(e.target.value)}>
                  <option value="Toronto, ON">Toronto, ON</option>
                  <option value="Vancouver, BC">Vancouver, BC</option>
                  <option value="Montreal, QC">Montreal, QC</option>
                  <option value="Calgary, AB">Calgary, AB</option>
                  <option value="Ottawa, ON">Ottawa, ON</option>
                  <option value="Edmonton, AB">Edmonton, AB</option>
                  <option value="Halifax, NS">Halifax, NS</option>
                  <option value="Winnipeg, MB">Winnipeg, MB</option>
                </select>
              </div>
              <div className="field">
                <label>Event Time / Hook</label>
                <input value={campTime} onChange={(e) => setCampTime(e.target.value)} required />
              </div>
              <div className="field">
                <label>Custom Promo Code (optional — auto-generated if blank)</label>
                <input placeholder="e.g. TORONTO50" value={campPromo} onChange={(e) => setCampPromo(e.target.value)} />
              </div>
              <div className="field">
                <label>Bonus Free Tokens</label>
                <input type="number" min={10} max={500} value={campTokens} onChange={(e) => setCampTokens(Number(e.target.value))} />
              </div>
            </div>
            <div className="field">
              <label>Campaign Theme / Event Title</label>
              <input value={campTheme} onChange={(e) => setCampTheme(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={launchingCamp}>
              {launchingCamp ? 'Launching Across All 5 Channels...' : 'Launch 1-Click Marketing Campaign'}
            </button>
          </form>

          {/* Launched Campaigns & Copy-Paste Promo Packs */}
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Launched Campaigns &amp; Ready-to-Post Packs ({marketingCampaigns.length})</h3>
            {marketingCampaigns.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                Click &ldquo;Launch 1-Click Marketing Campaign&rdquo; above to fire your first multi-channel campaign and generate your QR flyer &amp; social scripts.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {marketingCampaigns.map((c) => (
                  <div key={c.id} className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <strong>{c.city} — {c.theme}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {c.eventTime} • Promo Code: <strong>{c.promoCode}</strong> (+{c.bonusTokens} Tokens) • Broadcast: {c.stats?.broadcastSent ? 'Live' : 'Off'} • Push: {c.stats?.pushSentCount || 0} • Emails: {c.stats?.emailsSentCount || 0}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <a href={c.landingUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                          Open City SEO Page
                        </a>
                        <button type="button" className="btn btn-gold btn-sm" onClick={() => handleOpenQrFlyer(c.id)}>
                          <Printer size={13} /> Print QR Café Flyer
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('TikTok / Reels Script', c.assets?.tiktokScript || '')}>
                        Copy TikTok / Reels Script
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Reddit / Facebook Post', c.assets?.redditFacebookPost || '')}>
                        Copy Reddit / Facebook Post
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Eventbrite Listing', c.assets?.eventbriteListing || '')}>
                        Copy Eventbrite Listing
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Influencer DM Pitch', c.assets?.influencerDm || '')}>
                        Copy Influencer DM Pitch
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyMarketingText('Campaign Link', c.signupUrl)}>
                        Copy Signup Link
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1. PROFITS, ANALYTICS & GROWTH TOOLS */}
      {section === 'profits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* #25 Live Broadcast + #24 Creator Promo Codes + #39 CASL Drip + #41 Ambassadors */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>Live Broadcast Banner (All Online Users)</strong>
              {activeBroadcast && (
                <div className="soft-panel" style={{ fontSize: '0.8rem', color: '#be123c' }}>
                  Active: &ldquo;{activeBroadcast.message}&rdquo;
                </div>
              )}
              <input
                placeholder="e.g. 🔥 Dog Lovers Video Mixer starts in 10 mins!"
                value={broadcastInput}
                onChange={(e) => setBroadcastInput(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSendBroadcast(false)}>
                  Push Live Banner
                </button>
                {activeBroadcast && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSendBroadcast(true)}>
                    Clear
                  </button>
                )}
              </div>
            </div>

            <form className="card" onSubmit={handleCreatePromo} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>Creator / Influencer Promo Codes ({promoCodes.length})</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="CODE (e.g. TORONTO50)" value={newPromoCode} onChange={(e) => setNewPromoCode(e.target.value)} />
                <input type="number" style={{ width: 80 }} value={newPromoTokens} onChange={(e) => setNewPromoTokens(Number(e.target.value))} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="Creator Name" value={newPromoCreator} onChange={(e) => setNewPromoCreator(e.target.value)} />
                <button type="submit" className="btn btn-gold btn-sm">Create</button>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {promoCodes.slice(0, 4).map((p) => `${p.code} (${p.bonusTokens}🪙 • ${(p.usedBy || []).length}/${p.maxUses})`).join(' | ')}
              </div>
            </form>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>CASL Drip Email &amp; City Ambassadors</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <input value={dripSubject} onChange={(e) => setDripSubject(e.target.value)} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSendDripEmail}>
                  Send Drip
                </button>
              </div>
              {ambassadorApplications.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                  {ambassadorApplications.slice(0, 3).map((a) => (
                    <div key={a.id} className="soft-panel" style={{ fontSize: '0.76rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span><strong>@{a.screenName}</strong> ({a.city}) • {a.status}</span>
                      {a.status === 'Pending' && (
                        <button type="button" className="btn btn-gold btn-sm" onClick={() => handleApproveAmbassador(a.id, true)}>
                          Approve 15%
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* #46 Local Restaurant/Café Date-Spot Sponsorships & #48 In-Person Mixers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            <form className="card" onSubmit={handleAddSponsoredSpot} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>Local Date-Spot Sponsors ({sponsoredDateSpots.length} venues • ${sponsoredDateSpots.reduce((a, s) => a + Number(s.monthlyFeeCad || 0), 0)} CAD/mo)</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="City (e.g. Toronto, ON)" value={spotCity} onChange={(e) => setSpotCity(e.target.value)} />
                <input type="number" style={{ width: 90 }} value={spotFee} onChange={(e) => setSpotFee(Number(e.target.value))} title="Monthly CAD Fee" />
              </div>
              <input placeholder="Venue Name (e.g. Velvet Wine Bar)" value={spotVenue} onChange={(e) => setSpotVenue(e.target.value)} required />
              <input placeholder="10% Couple Coupon Offer" value={spotOffer} onChange={(e) => setSpotOffer(e.target.value)} />
              <button type="submit" className="btn btn-gold btn-sm">Add Partner Date Spot</button>
            </form>

            <form className="card" onSubmit={handleCreateInPersonMixer} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>Host In-Person 19+ Singles Mixer ({inPersonMixers.length} live)</strong>
              <input placeholder="Event Title (e.g. Calgary 30+ Wine Social)" value={mixTitle} onChange={(e) => setMixTitle(e.target.value)} required />
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="City" value={mixCity} onChange={(e) => setMixCity(e.target.value)} />
                <input type="number" style={{ width: 85 }} value={mixPrice} onChange={(e) => setMixPrice(Number(e.target.value))} title="Ticket Price CAD" />
              </div>
              <input placeholder="Venue Name & Address" value={mixVenue} onChange={(e) => setMixVenue(e.target.value)} required />
              <button type="submit" className="btn btn-primary btn-sm">Launch In-Person Mixer ($CAD)</button>
            </form>
          </div>

          <div className="card" style={{ overflowX: 'auto' }}>
            <h3 style={{ marginBottom: 12 }}>Monthly Total Profits (CAD)</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1.5px solid var(--border)', color: 'var(--text-soft)' }}>
                  <th style={{ padding: 8 }}>Month</th>
                  <th style={{ padding: 8 }}>Memberships</th>
                  <th style={{ padding: 8 }}>Token Sales</th>
                  <th style={{ padding: 8 }}>Paid Emojis</th>
                  <th style={{ padding: 8 }}>Tokens Spent</th>
                  <th style={{ padding: 8 }}>Total CAD Profit</th>
                </tr>
              </thead>
              <tbody>
                {monthlyProfits.map((m) => (
                  <tr key={m.month} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{m.month}</td>
                    <td style={{ padding: 8 }}>${m.membershipCad.toFixed(2)}</td>
                    <td style={{ padding: 8 }}>${m.tokenCad.toFixed(2)}</td>
                    <td style={{ padding: 8 }}>${m.emojiCad.toFixed(2)}</td>
                    <td style={{ padding: 8 }}>{m.tokensSpent} 🪙</td>
                    <td style={{ padding: 8, fontWeight: 800, color: '#059669' }}>${m.totalCad.toFixed(2)} CAD</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Profit Per User</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {profitPerUser.map((u) => (
                  <div key={u.id} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <div>
                      <strong>@{u.screenName}</strong> <span style={{ color: 'var(--text-muted)' }}>({u.fullName})</span>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{u.transactions} transactions</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#059669' }}>${u.totalCad.toFixed(2)} CAD</strong>
                      <div style={{ fontSize: '0.74rem', color: '#b45309' }}>{u.tokensSpent} Tokens spent</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Profit Per Paid Emoji Pack</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {profitPerEmojiPack.map((ep) => (
                  <div key={ep.packId} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <div>
                      <strong>{ep.packName}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{ep.salesCount} pack unlocks</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#059669' }}>${ep.cadProfit.toFixed(2)} CAD</strong>
                      <div style={{ fontSize: '0.74rem', color: '#b45309' }}>{ep.tokensEarned} Tokens</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. MEMBERS, GRANTS & IP BANS */}
      {section === 'members' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h3 style={{ marginBottom: 12 }}>Members Directory (Private Legal Names, IP &amp; Admin Grants)</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1.5px solid var(--border)', color: 'var(--text-soft)' }}>
                <th style={{ padding: 8 }}>Screen / Legal Name</th>
                <th style={{ padding: 8 }}>Email &amp; Last IP</th>
                <th style={{ padding: 8 }}>Plan &amp; Tokens</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8, textAlign: 'right' }}>Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: 8 }}>
                    <strong>@{m.screenName}</strong>
                    <div style={{ color: '#be123c', fontSize: '0.78rem', fontWeight: 600 }}>{m.fullName}</div>
                  </td>
                  <td style={{ padding: 8 }}>
                    <div>{m.email}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>IP: {m.lastIp}</div>
                  </td>
                  <td style={{ padding: 8 }}>
                    <div>{m.subscriptionActive ? m.subscriptionPlan : 'No Active Plan'}</div>
                    <strong style={{ color: '#b45309' }}>{m.tokenBalance} 🪙</strong>
                  </td>
                  <td style={{ padding: 8 }}>
                    <span className={`badge ${m.suspended ? 'badge-rose' : 'badge-emerald'}`}>
                      {m.suspended ? 'Suspended' : 'Active'}
                    </span>
                    {m.goldVerified && (
                      <div style={{ marginTop: 4 }}><span className="badge badge-gold">🛡️ Gold ID</span></div>
                    )}
                  </td>
                  <td style={{ padding: 8, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {m.goldVerifyStatus === 'pending' && !m.goldVerified && (
                        <button className="btn btn-gold btn-sm" onClick={() => handleGoldApprove(m.id, true)}>
                          ✓ Approve Gold ID
                        </button>
                      )}
                      <button className="btn btn-secondary btn-sm" onClick={() => openMemberDossier(m.id)}>
                        <Eye size={13} /> Comments &amp; Videos
                      </button>
                      <button className="btn btn-gold btn-sm" onClick={() => setGrantUser(m)}>
                        <Gift size={13} /> Tokens / Plan
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => toggleSuspend(m)}>
                        {m.suspended ? <CheckCircle2 size={13} /> : <Ban size={13} />}
                        {m.suspended ? 'Restore' : 'Suspend'}
                      </button>
                      {m.lastIp && m.lastIp !== 'unknown' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleIpBan(m.lastIp, true)}
                        >
                          <Globe size={13} /> Ban IP
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. CLOSE ROOMS, INVISIBLE STEALTH MONITOR, ARCHIVED CLOSED EVENTS & 7-DAY TEMP VIDEO REVIEW */}
      {section === 'rooms' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Invisible Admin Stealth Monitor Console */}
          {(stealthEvent || stealthRoomId) && (
            <div className="card" style={{ background: '#0f172a', color: '#f8fafc', borderColor: '#334155' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <div>
                  <span className="badge badge-emerald" style={{ marginBottom: 4 }}>
                    INVISIBLE STEALTH MODE — Not in user list • Zero notice sent
                  </span>
                  <h3 style={{ color: '#fff', marginTop: 4 }}>
                    {stealthEvent ? `Monitoring Event: ${stealthEvent.title}` : `Monitoring Live Room: ${stealthRoomId}`}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {stealthEvent && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        handleToggleRoom(stealthEvent);
                        exitStealth();
                      }}
                    >
                      Close &amp; Archive Event Now
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={exitStealth}>
                    Exit Silent Monitor
                  </button>
                </div>
              </div>

              {stealthState && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 14 }}>
                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: 12, borderRadius: 12 }}>
                    <strong style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                      Live Users in Lobby ({stealthState.lobbyUsers.length})
                    </strong>
                    {stealthState.lobbyUsers.length === 0 ? (
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 6 }}>No users currently in this event lobby.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        {stealthState.lobbyUsers.map((u) => (
                          <div key={u.id} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                            <span><strong>@{u.screenName}</strong> ({u.fullName})</span>
                            <span style={{ color: u.roomId ? '#34d399' : '#94a3b8' }}>
                              {u.roomId ? 'In Video Call' : 'In Lobby'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: 12, borderRadius: 12 }}>
                    <strong style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                      Active 1-on-1 Video Calls ({stealthState.liveRooms.length})
                    </strong>
                    {stealthState.liveRooms.length === 0 ? (
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 6 }}>No active 1-on-1 calls in this room yet.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        {stealthState.liveRooms.map((r) => (
                          <div key={r.roomId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                            <span>{r.participants.map((p) => `@${p.screenName}`).join(' ↔ ')}</span>
                            <button
                              type="button"
                              className="btn btn-gold btn-sm"
                              onClick={() => watchStealthRoom(r.roomId)}
                            >
                              <Eye size={12} /> Watch Live
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Live Silent Video Feeds & In-Call Chat */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                {Object.keys(stealthFrames).length === 0 ? (
                  <div style={{ background: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 12, fontSize: '0.82rem', color: '#94a3b8' }}>
                    Waiting for live video frames from participants in {stealthRoomId || 'this event'}… Frames appear automatically every few seconds with zero notice to users.
                  </div>
                ) : (
                  Object.entries(stealthFrames).map(([handle, info]) => (
                    <div key={handle} style={{ background: '#020617', borderRadius: 12, padding: 8, border: '1px solid #334155' }}>
                      <img src={info.frame} alt={handle} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 8 }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginTop: 6, color: '#cbd5e1' }}>
                        <strong>{handle}</strong>
                        <span>{info.at ? new Date(info.at).toLocaleTimeString() : 'Live'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {stealthChat.length > 0 && (
                <div style={{ marginTop: 12, background: 'rgba(255,255,255,0.06)', padding: 10, borderRadius: 10, maxHeight: 140, overflowY: 'auto', fontSize: '0.8rem' }}>
                  <div style={{ color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}>Live In-Call Chat (Silent Tap):</div>
                  {stealthChat.map((c, i) => (
                    <div key={i}><strong>{c.from}:</strong> {c.text}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Active Live Video Dating Event Rooms */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <h3>Active Video Dating Event Rooms</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { loadOverview(); loadLiveRooms(); }}>
                <RefreshCw size={13} /> Refresh Live Rooms
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {events.filter((e) => !e.archived && e.status !== 'CLOSED').map((evt) => (
                <div key={evt.id} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <strong>{evt.title}</strong>{' '}
                    <span className={`badge ${evt.status === 'LIVE NOW' ? 'badge-emerald' : 'badge-purple'}`}>{evt.status}</span>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {evt.realConnected} real users connected • Host: {evt.host}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleSponsorVideoEvent(evt)}
                    >
                      🤝 {evt.sponsorName ? `Sponsor: ${evt.sponsorName}` : 'Add Brand Sponsor'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => enterStealthEvent(evt)}
                      title="Enter silently without appearing in the user list or notifying participants"
                    >
                      <Eye size={13} /> Enter Silently (Hidden)
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleToggleRoom(evt)}
                    >
                      Close &amp; Archive
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active 1-on-1 Live Video Calls (including direct video dates) */}
          {liveRooms.length > 0 && (
            <div className="card">
              <h3 style={{ marginBottom: 10 }}>Live 1-on-1 Video Calls Right Now ({liveRooms.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {liveRooms.map((r) => (
                  <div key={r.roomId} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong>{r.eventTitle}</strong> — {r.participants.map((p) => `@${p.screenName}`).join(' ↔ ')}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
                        Room ID: {r.roomId} • Started {new Date(r.startedAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => watchStealthRoom(r.roomId)}>
                      <Eye size={13} /> Silent Monitor (Hidden)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Archived Closed Events */}
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>
              Archived Closed Events ({events.filter((e) => e.archived || e.status === 'CLOSED').length})
            </h3>
            {events.filter((e) => e.archived || e.status === 'CLOSED').length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                No archived closed events yet. Events automatically archive here when they reach their closing time or are closed by Admin.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {events.filter((e) => e.archived || e.status === 'CLOSED').map((evt) => {
                  const linkedCount = videoRecordings.filter((r) => r.eventId === evt.id || r.eventTitle === evt.title).length;
                  return (
                    <div key={evt.id} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <strong>{evt.title}</strong>{' '}
                        <span className="badge badge-rose">ARCHIVED / CLOSED</span>
                        {linkedCount > 0 && (
                          <span className="badge badge-gold" style={{ marginLeft: 6 }}>
                            {linkedCount} Temp Review Video(s)
                          </span>
                        )}
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', marginTop: 2 }}>
                          Archived {evt.archivedAt ? new Date(evt.archivedAt).toLocaleString() : new Date(evt.endsAt).toLocaleString()} • Host: {evt.host}
                        </div>
                      </div>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggleRoom(evt)}
                      >
                        Unarchive &amp; Reopen
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>7-Day Temporary Video Review Archive ({videoRecordings.length})</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>
              Video date frames &amp; transcripts are saved temporarily for 7 days for Admin safety review and automatically purged after 7 days.
            </p>
            {videoRecordings.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No temporary review videos in the last 7 days.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {videoRecordings.map((rec) => (
                  <div key={rec.id} className="soft-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <strong>{rec.eventTitle} — {rec.participants.join(' & ')}</strong>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        {rec.heldForEvidence ? (
                          <span className="badge badge-rose">🔒 ON LEGAL HOLD (No Auto-Delete)</span>
                        ) : (
                          <span className="badge badge-gold">Auto-deletes {new Date(rec.expiresAt).toLocaleDateString()}</span>
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm ${rec.heldForEvidence ? 'btn-secondary' : 'btn-gold'}`}
                          onClick={() => handleToggleHoldRecording(rec)}
                        >
                          {rec.heldForEvidence ? '🔓 Release Hold' : '🔒 Hold Proof'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleDownloadRecording(rec)}
                        >
                          ⬇️ Download Proof
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={Boolean(rec.heldForEvidence)}
                          onClick={() => handlePurgeRecording(rec.id)}
                          title={rec.heldForEvidence ? 'Release Legal Hold first to purge' : 'Delete recording early'}
                        >
                          Purge
                        </button>
                      </div>
                    </div>
                    {rec.heldForEvidence && (
                      <div style={{ fontSize: '0.78rem', color: '#be123c', background: '#fff1f2', padding: '6px 10px', borderRadius: 8, marginBottom: 8, border: '1px solid #fecdd3' }}>
                        <strong>Legal Hold Active:</strong> {rec.holdReason} {rec.heldBy ? `• Held by ${rec.heldBy}` : ''} {rec.heldAt ? `on ${new Date(rec.heldAt).toLocaleString()}` : ''}
                      </div>
                    )}
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginBottom: 8 }}>
                      Room ID: {rec.id} • Started {new Date(rec.startedAt).toLocaleString()} • {(rec.snapshots || []).length} review frames
                    </div>
                    {(rec.snapshots || []).length > 0 && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        {rec.snapshots.map((s, idx) => (
                          <div key={idx} style={{ textAlign: 'center' }}>
                            <img src={s.frame} alt="Review frame" style={{ width: 110, height: 82, borderRadius: 8, objectFit: 'cover' }} />
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-soft)' }}>
                              {s.by} • {s.at ? new Date(s.at).toLocaleTimeString() : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {(rec.chatTranscript || []).length > 0 && (
                      <div style={{ fontSize: '0.8rem', background: '#fff', padding: 8, borderRadius: 8 }}>
                        {rec.chatTranscript.map((c, idx) => (
                          <div key={idx}><strong>{c.from}:</strong> {c.text}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. FLAGGED / RACIST / BAD MESSAGES & BANNED IPs */}
      {section === 'moderation' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileWarning size={18} color="#e11d48" /> Flagged / Bad Messages
              </h3>
              <select style={{ width: 'auto' }} value={flagFilter} onChange={(e) => setFlagFilter(e.target.value)}>
                <option value="ALL">All Categories</option>
                <option value="Racism / Hate Speech">Racism / Hate Speech</option>
                <option value="Harassment / Threats">Harassment / Threats</option>
                <option value="Explicit / NSFW">Explicit / NSFW</option>
                <option value="Scam / Solicitation">Scam / Solicitation</option>
                <option value="Privacy / Doxxing">Privacy / Doxxing</option>
              </select>
            </div>
            {filteredFlags.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No flagged messages in this category.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredFlags.map((f) => (
                  <div key={f.id} className="soft-panel" style={{ fontSize: '0.84rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{f.screenName} ({f.fullName}) • IP: {f.ip}</strong>
                      <span className="badge badge-rose">{f.category}</span>
                    </div>
                    <div style={{ background: '#fff', padding: 8, borderRadius: 8, border: '1px solid #fecdd3', color: '#be123c', marginBottom: 6 }}>
                      &ldquo;{f.text}&rdquo;
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                        {f.context} • {new Date(f.createdAt).toLocaleString()}
                      </span>
                      {f.ip && f.ip !== 'unknown' && (
                        <button className="btn btn-primary btn-sm" onClick={() => handleIpBan(f.ip, true)}>
                          Ban IP
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={18} color="#be123c" /> Banned IP Addresses ({bannedIps.length})
            </h3>
            {bannedIps.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No IPs are currently banned.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bannedIps.map((b) => (
                  <div key={b.ip} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                    <div>
                      <strong>{b.ip}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{b.reason}</div>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleIpBan(b.ip, false)}>
                      Unban
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. USER ISSUES (WITH PROOF) & DISPUTES */}
      {section === 'issues' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>User Issues &amp; Proof ({issues.length})</h3>
            {issues.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No user issues submitted.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {issues.map((i) => (
                  <div key={i.id} className="soft-panel" style={{ fontSize: '0.84rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{i.category}</strong>
                      <span className={`badge ${i.status === 'Resolved' ? 'badge-emerald' : 'badge-gold'}`}>{i.status}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginBottom: 6 }}>
                      From {i.reporterScreenName} ({i.reporterFullName}) {i.reportedScreenName ? `• Against ${i.reportedScreenName}` : ''}
                      {i.videoRecordingId ? ` • Video ID: ${i.videoRecordingId}` : ''}
                    </div>
                    <p style={{ marginBottom: 8 }}>{i.description}</p>
                    {(i.proofUrls || []).length > 0 && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        {i.proofUrls.map((url, idx) => (
                          <a key={idx} href={url} target="_blank" rel="noreferrer">
                            <img src={url} alt="Proof" style={{ width: 76, height: 76, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-strong)' }} />
                          </a>
                        ))}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {i.reportedScreenName && (
                        <button
                          className="btn btn-gold btn-sm"
                          onClick={() => openMemberDossier(i.reportedScreenName)}
                        >
                          <Eye size={13} /> Inspect {i.reportedScreenName}
                        </button>
                      )}
                      <button className="btn btn-secondary btn-sm" onClick={() => handleIssueStatus(i.id, 'Under Review')}>
                        Under Review
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => handleIssueStatus(i.id, 'Resolved')}>
                        Mark Resolved
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>User Disputes / Ban Appeals ({disputes.length})</h3>
            {disputes.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No disputes submitted.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {disputes.map((d) => (
                  <div key={d.id} className="soft-panel" style={{ fontSize: '0.84rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{d.screenName || d.email}</strong>
                      <span className={`badge ${d.status === 'Approved' ? 'badge-emerald' : d.status === 'Denied' ? 'badge-rose' : 'badge-gold'}`}>
                        {d.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)', marginBottom: 6 }}>
                      Email: {d.email} • IP: {d.ip}
                    </div>
                    <p style={{ marginBottom: 8 }}>{d.reason}</p>
                    {d.status === 'Pending' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-primary btn-sm" onClick={() => handleDisputeResolve(d.id, 'Approved')}>
                          Approve &amp; Unban
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleDisputeResolve(d.id, 'Denied')}>
                          Deny
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Member Comments & Participated Videos Dossier Modal */}
      {(dossier || loadingDossier) && (
        <div className="modal-backdrop" onClick={() => setDossier(null)}>
          <div className="modal-card" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            {loadingDossier && !dossier ? (
              <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                Loading member comments &amp; participated videos...
              </div>
            ) : (
              dossier && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 12 }}>
                    <div>
                      <span className="badge badge-rose" style={{ marginBottom: 6 }}>MEMBER ACTIVITY &amp; EVIDENCE DOSSIER</span>
                      <h3 style={{ fontSize: '1.45rem' }}>
                        @{dossier.member.screenName} ({dossier.member.fullName})
                      </h3>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {dossier.member.email} • IP: {dossier.member.lastIp} • {dossier.member.location}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
                        <Printer size={14} /> Export / Print Report
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setDossier(null)}>
                        <X size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Flagged / Bad Comments */}
                  <div>
                    <h4 style={{ marginBottom: 8, color: '#be123c' }}>
                      Flagged / Blocked Comments ({dossier.flaggedComments.length})
                    </h4>
                    {dossier.flaggedComments.length === 0 ? (
                      <div className="soft-panel" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        No flagged comments for this user.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {dossier.flaggedComments.map((f) => (
                          <div key={f.id} className="soft-panel" style={{ fontSize: '0.84rem', borderColor: '#fecdd3' }}>
                            <span className="badge badge-rose" style={{ marginRight: 8 }}>{f.category}</span>
                            <strong style={{ color: '#be123c' }}>&ldquo;{f.text}&rdquo;</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', marginTop: 4 }}>
                              {f.context} • {new Date(f.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Participated 7-Day Video Dates */}
                  <div>
                    <h4 style={{ marginBottom: 8 }}>
                      7-Day Video Dates Participated In ({dossier.participatedVideos.length})
                    </h4>
                    {dossier.participatedVideos.length === 0 ? (
                      <div className="soft-panel" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        No video dates recorded in the last 7 days.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {dossier.participatedVideos.map((rec) => (
                          <div key={rec.id} className="soft-panel" style={{ fontSize: '0.84rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <strong>{rec.eventTitle} ({rec.participants.join(' & ')})</strong>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                                {new Date(rec.startedAt).toLocaleString()}
                              </span>
                            </div>
                            {(rec.snapshots || []).length > 0 && (
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '8px 0' }}>
                                {rec.snapshots.map((s, idx) => (
                                  <img key={idx} src={s.frame} alt="Video snapshot" style={{ width: 104, height: 78, borderRadius: 8, objectFit: 'cover' }} />
                                ))}
                              </div>
                            )}
                            {(rec.chatTranscript || []).length > 0 && (
                              <div style={{ background: '#fff', padding: 8, borderRadius: 8, fontSize: '0.78rem' }}>
                                {rec.chatTranscript.map((c, idx) => (
                                  <div key={idx}><strong>{c.from}:</strong> {c.text}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recent Sent Comments & Messages */}
                  <div>
                    <h4 style={{ marginBottom: 8 }}>
                      Sent Messages &amp; Comments ({dossier.comments.length})
                    </h4>
                    {dossier.comments.length === 0 ? (
                      <div className="soft-panel" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        No sent messages yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                        {dossier.comments.map((c) => (
                          <div key={c.id} className="soft-panel" style={{ fontSize: '0.83rem', padding: '8px 12px' }}>
                            <div>{c.text}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)', marginTop: 2 }}>
                              {c.context} • {new Date(c.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Grant Tokens / Plan Modal */}
      {grantUser && (
        <div className="modal-backdrop" onClick={() => setGrantUser(null)}>
          <form className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()} onSubmit={handleGrantSubmit}>
            <h3 style={{ marginBottom: 12 }}>Grant Tokens or Plan to @{grantUser.screenName}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Add Tokens (0 for none)</label>
                <input
                  type="number"
                  min={0}
                  value={grantTokens}
                  onChange={(e) => setGrantTokens(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Grant Membership Plan (optional)</label>
                <select value={grantPlanId} onChange={(e) => setGrantPlanId(e.target.value)}>
                  <option value="">Do not change plan</option>
                  <option value="plan-1m">1-Month Pass</option>
                  <option value="plan-3m">3-Month Plan</option>
                  <option value="plan-6m">6-Month Plan</option>
                  <option value="plan-12m">12-Month Annual VIP</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setGrantUser(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Apply Admin Credit
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
