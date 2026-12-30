import React, { useEffect, useRef, useState } from 'react';
import { Send, Smile, Lock, Crown, Sparkles, Video, ArrowLeft, Ban, UserX, Check, CheckCheck, BadgeCheck, Gift, MapPin, Calendar } from 'lucide-react';
import { apiRequest } from '../api.js';

const ICEBREAKERS = [
  'What hobby could you talk about for hours?',
  'Best coffee spot or hidden gem in your city?',
  'Want to hop into a 5-minute Video Date tonight?',
  'What was the highlight of your week so far?'
];

export default function ChatView({
  user,
  config,
  initialPartner,
  incomingMessage,
  wsRef,
  subscribeWs,
  onRequestVideoDate,
  onGoToStore,
  onUserUpdate,
  showToast
}) {
  const [matches, setMatches] = useState([]);
  const [activePartner, setActivePartner] = useState(initialPartner || null);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialPartner));
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [showEmojiTray, setShowEmojiTray] = useState(false);
  const [showGiftTray, setShowGiftTray] = useState(false);
  const [wingmanTips, setWingmanTips] = useState([]);
  const [sendingClip, setSendingClip] = useState(false);
  const [chemistryBrief, setChemistryBrief] = useState(null);
  const [showBrief, setShowBrief] = useState(false);

  async function handleToggleBrief() {
    if (!activePartner) return;
    if (showBrief) {
      setShowBrief(false);
      return;
    }
    try {
      const res = await apiRequest(`/api/chat/${activePartner.id}/chemistry-brief`);
      setChemistryBrief(res);
      setShowBrief(true);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleExtendMomentum() {
    if (!activePartner) return;
    try {
      const res = await apiRequest(`/api/matches/${activePartner.id}/extend`, { method: 'POST' });
      if (res.user) onUserUpdate?.(res.user);
      showToast(res.freeUsed ? 'Match timer extended by +48h (Free)!' : 'Match timer extended by +48h (10 Tokens).');
      loadMatches();
      setActivePartner((prev) =>
        prev
          ? { ...prev, momentumHoursLeft: (prev.momentumHoursLeft || 0) + 48, freeExtendAvailable: false }
          : prev
      );
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleLoadWingman() {
    if (!activePartner) return;
    try {
      const res = await apiRequest(`/api/chat/${activePartner.id}/wingman`);
      setWingmanTips(res.suggestions || []);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSecondDateVote(wantSecondDate) {
    if (!activePartner) return;
    try {
      const res = await apiRequest('/api/dates/second-date-vote', {
        method: 'POST',
        body: JSON.stringify({ partnerId: activePartner.id, wantSecondDate })
      });
      if (res.mutualSecondDate) {
        showToast(`🎉 Second Date Spark with @${activePartner.screenName}! You both voted YES!`);
      } else if (wantSecondDate) {
        showToast('Recorded your YES for a Second Date! We will alert you if they say YES too.');
      } else {
        showToast('Sent a kind Graceful Close note.');
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  function handleAttachMediaClip(e) {
    const file = e.target.files?.[0];
    if (!file || !activePartner) return;
    if (file.size > 3.5 * 1024 * 1024) {
      showToast('Please pick an audio or video clip under 3.5 MB.');
      return;
    }
    const mediaType = file.type.startsWith('video') ? 'video' : 'audio';
    setSendingClip(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const res = await apiRequest(`/api/messages/${activePartner.id}`, {
          method: 'POST',
          body: JSON.stringify({
            text: mediaType === 'video' ? '🎬 Sent a short video clip' : '🎙️ Sent a voice message',
            mediaUrl: reader.result,
            mediaType
          })
        });
        setMessages((prev) => [...prev, res.message]);
        showToast(mediaType === 'video' ? '🎬 Video clip sent!' : '🎙️ Voice message sent!');
      } catch (err) {
        showToast(err.message);
      } finally {
        setSendingClip(false);
      }
    };
    reader.readAsDataURL(file);
  }
  const [showDatePlanner, setShowDatePlanner] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState(null);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const flags = config?.featureFlags || {};
  const typingTimeoutRef = useRef(null);
  const endRef = useRef(null);

  async function handleSendGift(gift) {
    if (!activePartner) return;
    try {
      const res = await apiRequest('/api/billing/send-gift', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: activePartner.id, giftId: gift.id })
      });
      onUserUpdate(res.user);
      setMessages((prev) => [...prev, res.message]);
      setShowGiftTray(false);
      showToast(`🎁 Sent ${gift.symbol} ${gift.name} (${gift.tokens} Tokens)!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleGracefulClose() {
    if (!activePartner) return;
    if (!window.confirm(`Send a polite closing note and unmatch @${activePartner.screenName}?`)) return;
    try {
      await apiRequest(`/api/messages/${activePartner.id}`, {
        method: 'POST',
        body: JSON.stringify({
          text: 'Thank you so much for chatting with me! I did not feel a romantic spark, so I am going to gracefully step back—wishing you the very best on TalkDate.'
        })
      }).catch(() => {});
      await apiRequest(`/api/users/${activePartner.id}/unmatch`, { method: 'POST' });
      showToast('Sent polite close & unmatched.');
      setActivePartner(null);
      setMobileShowThread(false);
      loadMatches();
    } catch (err) {
      showToast(err.message);
    }
  }

  function downloadVideoCalendarInvite() {
    if (!activePartner) return;
    const start = new Date(Date.now() + 24 * 3600 * 1000);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nDTSTART:${fmt(start)}\nDTEND:${fmt(end)}\nSUMMARY:TalkDate Video Date with @${activePartner.screenName}\nDESCRIPTION:Join live on TalkDate!\nEND:VEVENT\nEND:VCALENDAR`;
    const blob = new Blob([ics], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `TalkDate-${activePartner.screenName}.ics`;
    a.click();
    showToast('📅 Calendar invite downloaded!');
  }

  const ownedPacks = new Set(user.ownedEmojiPacks || []);

  async function loadMatches() {
    try {
      const data = await apiRequest('/api/matches');
      const list = data.matches || [];
      setMatches(list);
      if (!activePartner && list.length > 0) {
        setActivePartner(list[0]);
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadMessages(partnerId) {
    if (!partnerId) return;
    try {
      const data = await apiRequest(`/api/messages/${partnerId}`);
      setMessages(data.messages || []);
      apiRequest(`/api/messages/${partnerId}/read`, { method: 'POST' }).catch(() => {});
    } catch (err) {
      showToast(err.message);
    }
  }

  useEffect(() => {
    if (!subscribeWs) return;
    return subscribeWs((evt) => {
      if (evt.type === 'typing' && activePartner && evt.fromUserId === activePartner.id) {
        setPartnerTyping(Boolean(evt.isTyping));
      } else if (evt.type === 'messages_read' && activePartner && evt.byUserId === activePartner.id) {
        setMessages((prev) =>
          prev.map((m) => (m.from === user.id && !m.readAt ? { ...m, readAt: evt.readAt } : m))
        );
      }
    });
  }, [subscribeWs, activePartner?.id, user.id]);

  function notifyTyping(val) {
    setText(val);
    if (!activePartner || !wsRef?.current || wsRef.current.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ type: 'typing', toUserId: activePartner.id, isTyping: true }));
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (wsRef.current?.readyState === 1) {
        wsRef.current.send(JSON.stringify({ type: 'typing', toUserId: activePartner.id, isTyping: false }));
      }
    }, 1500);
  }

  async function handleUnmatch() {
    if (!activePartner) return;
    if (!window.confirm(`Unmatch @${activePartner.screenName}?`)) return;
    try {
      await apiRequest(`/api/users/${activePartner.id}/unmatch`, { method: 'POST' });
      showToast(`Unmatched @${activePartner.screenName}.`);
      setActivePartner(null);
      setMobileShowThread(false);
      loadMatches();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBlock() {
    if (!activePartner) return;
    if (!window.confirm(`Block @${activePartner.screenName}? They will be hidden across the entire app.`)) return;
    try {
      await apiRequest(`/api/users/${activePartner.id}/block`, { method: 'POST' });
      showToast(`Blocked @${activePartner.screenName}.`);
      setActivePartner(null);
      setMobileShowThread(false);
      loadMatches();
    } catch (err) {
      showToast(err.message);
    }
  }

  useEffect(() => {
    loadMatches();
  }, []);

  useEffect(() => {
    if (initialPartner) setActivePartner(initialPartner);
  }, [initialPartner]);

  useEffect(() => {
    if (activePartner?.id) loadMessages(activePartner.id);
  }, [activePartner?.id]);

  useEffect(() => {
    if (
      incomingMessage &&
      activePartner &&
      (incomingMessage.from === activePartner.id || incomingMessage.to === activePartner.id)
    ) {
      setMessages((prev) =>
        prev.some((m) => m.id === incomingMessage.id) ? prev : [...prev, incomingMessage]
      );
    }
  }, [incomingMessage, activePartner]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e) {
    if (e) e.preventDefault();
    if (!activePartner) return;
    if (!text.trim() && !selectedEmoji) return;

    try {
      const data = await apiRequest(`/api/messages/${activePartner.id}`, {
        method: 'POST',
        body: JSON.stringify({
          text,
          emojiId: selectedEmoji?.id || null
        })
      });
      setMessages((prev) => [...prev, data.message]);
      setText('');
      setSelectedEmoji(null);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function quickBuyPack(pack, payWith = 'tokens') {
    try {
      const res = await apiRequest('/api/billing/emoji-pack', {
        method: 'POST',
        body: JSON.stringify({ packId: pack.id, payWith })
      });
      onUserUpdate(res.user);
      showToast(
        payWith === 'tokens'
          ? `Unlocked "${pack.name}" for ${pack.priceTokens} Tokens!`
          : `Unlocked "${pack.name}" ($${pack.priceCad.toFixed(2)} CAD)!`
      );
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: '1.9rem' }}>Messages &amp; Paid Emojis</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Real-time chat with your mutual matches — send animated Paid Emojis to stand out.
          </p>
        </div>
        <button className="btn btn-gold btn-sm" onClick={onGoToStore}>
          <Crown size={15} /> Paid Emoji Store
        </button>
      </div>

      {!user.subscription?.active && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            borderColor: 'rgba(245, 158, 11, 0.45)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <strong>Membership Required ($15.00 CAD / month)</strong>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Activate your $15 CAD monthly plan to send unlimited messages and join Video Dating Events.
            </div>
          </div>
          <button className="btn btn-gold btn-sm" onClick={onGoToStore}>
            Activate $15 CAD Plan
          </button>
        </div>
      )}

      <div className="chat-layout">
        {/* Sidebar */}
        <div className={`chat-sidebar ${mobileShowThread ? 'mobile-hidden' : ''}`}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-soft)', padding: '6px 8px' }}>
            MUTUAL MATCHES ({matches.length})
          </div>
          {matches.length === 0 ? (
            <div style={{ padding: 18, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No matches yet. Like someone in Discover or spark during a Video Dating Event!
            </div>
          ) : (
            matches.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setActivePartner(m);
                  setMobileShowThread(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 10,
                  borderRadius: 14,
                  textAlign: 'left',
                  background: activePartner?.id === m.id ? '#fff1f2' : 'transparent',
                  border: activePartner?.id === m.id ? '1.5px solid #fecdd3' : '1px solid transparent'
                }}
              >
                <img
                  src={m.photos?.[0] || 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80'}
                  alt={m.screenName}
                  style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.92rem' }}>@{m.screenName}</strong>
                    <span style={{ fontSize: '0.74rem', color: '#fb7185', fontWeight: 700 }}>
                      {m.matchPotential?.overall}%
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {m.lastMessage?.text || m.lastMessage?.emoji?.label || m.location}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Thread */}
        <div className={`chat-thread ${!mobileShowThread ? 'mobile-hidden' : ''}`}>
          {!activePartner ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              Select a match to start chatting.
            </div>
          ) : (
            <>
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: 6 }}
                    onClick={() => setMobileShowThread(false)}
                    title="Back to Matches"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <img
                    src={activePartner.photos?.[0]}
                    alt={activePartner.screenName}
                    style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div>
                    <strong style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      @{activePartner.screenName}, {activePartner.age}
                      {activePartner.selfieVerified && <BadgeCheck size={14} color="#059669" title="Verified Real" />}
                    </strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {partnerTyping ? (
                        <span style={{ color: '#e11d48', fontWeight: 700 }}>typing...</span>
                      ) : (
                        `${activePartner.location} • ${activePartner.matchPotential?.overall || 85}% Match Potential`
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onRequestVideoDate?.(activePartner.id)}
                  >
                    <Video size={14} /> Video Date
                  </button>
                  {flags.firstDateChemistryBrief && (
                    <button
                      type="button"
                      className={`btn btn-sm ${showBrief ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={handleToggleBrief}
                      title="First-Date Chemistry Brief"
                    >
                      Date Brief
                    </button>
                  )}
                  {flags.noPenPalsTimer && !activePartner.momentumUnlocked && (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={handleExtendMomentum}
                      title="72-Hour No Pen-Pals Timer — click to add +48h"
                    >
                      {activePartner.momentumHoursLeft ?? 72}h left (+48h {activePartner.freeExtendAvailable ? 'Free' : '10t'})
                    </button>
                  )}
                  {flags.scheduledVideoCalendar && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={downloadVideoCalendarInvite}
                      title="Save Video Date Calendar Invite (.ics)"
                    >
                      <Calendar size={14} />
                    </button>
                  )}
                  {flags.cityDatePlanner && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowDatePlanner((v) => !v)}
                      title="Curated City First-Date Planner"
                    >
                      <MapPin size={14} />
                    </button>
                  )}
                  {flags.antiGhostingClose && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleGracefulClose}
                      title="Polite Anti-Ghosting Close"
                    >
                      Close
                    </button>
                  )}
                  {flags.aiChatWingman && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleLoadWingman}
                      title="Conversation Icebreakers"
                    >
                      Icebreakers
                    </button>
                  )}
                  {flags.secondDateFollowUp && (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => handleSecondDateVote(window.confirm(`Did you feel a spark with @${activePartner.screenName}? Click OK for YES (Second Date!), or Cancel to send a kind Graceful Close.`))}
                      title="24h Second-Date Follow-Up"
                    >
                      2nd Date?
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleUnmatch}
                    title="Unmatch"
                  >
                    <UserX size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#be123c', borderColor: '#fecdd3' }}
                    onClick={handleBlock}
                    title="Block User"
                  >
                    <Ban size={14} />
                  </button>
                </div>
              </div>

              {showBrief && chemistryBrief && (
                <div
                  style={{
                    padding: '12px 16px',
                    background: 'linear-gradient(135deg, #fff1f2, #fffbeb)',
                    borderBottom: '1px solid #fecdd3',
                    fontSize: '0.84rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: '#be123c' }}>
                      First-Date Chemistry Brief • {chemistryBrief.overallScore}% Match
                    </strong>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowBrief(false)}>Close</button>
                  </div>
                  <div>
                    <strong>Top 3 Shared Passions:</strong> {(chemistryBrief.topSharedPassions || []).join(' • ')}
                  </div>
                  <div>
                    <strong>Playful Debate ({chemistryBrief.playfulDebate?.dimension}):</strong> {chemistryBrief.playfulDebate?.prompt}
                  </div>
                  {chemistryBrief.recommendedSpot && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span>
                        <strong>Partner Spot:</strong> {chemistryBrief.recommendedSpot.venueName} ({chemistryBrief.recommendedSpot.city}) — {chemistryBrief.recommendedSpot.offer}
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setText(`Want to check out ${chemistryBrief.recommendedSpot.venueName}? We get ${chemistryBrief.recommendedSpot.offer}!`);
                          setShowBrief(false);
                        }}
                      >
                        Suggest Spot
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="chat-messages">
                {messages.map((msg) => {
                  const isMe = msg.from === user.id;
                  return (
                    <div key={msg.id} className={`msg-bubble ${isMe ? 'me' : 'them'}`}>
                      {msg.emoji && (
                        <div className={`paid-emoji-badge ${msg.emoji.effect ? `effect-${msg.emoji.effect}` : ''}`}>
                          <span>{msg.emoji.symbol}</span>
                          <div style={{ fontSize: '0.74rem', lineHeight: 1.2 }}>
                            <div style={{ fontWeight: 700 }}>{msg.emoji.label}</div>
                            {msg.emoji.paid && (
                              <div style={{ fontSize: '0.66rem', color: isMe ? '#fef3c7' : '#b45309', fontWeight: 700 }}>
                                ★ Paid Emoji • {msg.emoji.packName}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      {msg.text && <div>{msg.text}</div>}
                      {msg.mediaUrl && msg.mediaType === 'audio' && (
                        <audio controls src={msg.mediaUrl} style={{ marginTop: 6, maxWidth: 220, height: 32 }} />
                      )}
                      {msg.mediaUrl && msg.mediaType === 'video' && (
                        <video controls playsInline src={msg.mediaUrl} style={{ marginTop: 6, maxWidth: 230, borderRadius: 10 }} />
                      )}
                      {isMe && (
                        <div style={{ fontSize: '0.68rem', opacity: 0.85, marginTop: 4, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 3 }}>
                          {msg.readAt ? (
                            <>
                              <CheckCheck size={12} /> Read
                            </>
                          ) : (
                            <>
                              <Check size={12} /> Sent
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {messages.length < 3 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', marginBottom: 6, fontWeight: 700 }}>
                      💬 QUICK ICEBREAKERS (TAP TO FILL)
                    </div>
                    <div className="chip-grid">
                      {ICEBREAKERS.map((q) => (
                        <button key={q} type="button" className="chip" onClick={() => setText(q)}>
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* #15 City Date Planner Tray */}
              {showDatePlanner && flags.cityDatePlanner && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '10px 16px', background: '#fff1f2' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#be123c', marginBottom: 6 }}>
                    📍 CURATED FIRST-DATE IDEAS ({activePartner.location})
                  </div>
                  {flags.sponsoredDateSpots && (config?.sponsoredDateSpots || []).length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
                      {(config.sponsoredDateSpots || []).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          className="soft-panel"
                          style={{ textAlign: 'left', fontSize: '0.78rem', padding: '6px 10px', background: '#fef3c7', borderColor: '#fde68a' }}
                          onClick={() => {
                            setText(`Want to meet at ${sp.venueName} (${sp.city})? Official TalkDate Partner Spot — ${sp.offer}!`);
                            setShowDatePlanner(false);
                          }}
                        >
                          <strong style={{ color: '#92400e' }}>★ Official Partner: {sp.venueName} ({sp.city})</strong> — {sp.offer}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="chip-grid">
                    {(
                      config?.cityDateSpots?.[activePartner.location?.split(',')[0]?.trim()] ||
                      config?.cityDateSpots?.Default ||
                      ['Local Coffee Shop Walk', 'Art Gallery & Dinner']
                    ).map((spot) => (
                      <button
                        key={spot}
                        type="button"
                        className="chip selected"
                        onClick={() => {
                          setText(`Would you like to meet for a first date at: ${spot}?`);
                          setShowDatePlanner(false);
                        }}
                      >
                        📍 {spot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* #16 Virtual Token Gifts Tray */}
              {showGiftTray && flags.virtualTokenGifts && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '10px 16px', background: '#fffbeb' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', marginBottom: 6 }}>
                    🎁 SEND A VIRTUAL TOKEN GIFT TO @{activePartner.screenName}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(config?.virtualGifts || []).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => handleSendGift(g)}
                      >
                        {g.symbol} {g.name} ({g.tokens} 🪙)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {wingmanTips.length > 0 && (
                <div style={{ padding: '8px 14px', background: '#f5f3ff', borderTop: '1px solid #ddd6fe', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#6d28d9', fontWeight: 700 }}>
                    <span>Suggested Icebreakers (Click to fill):</span>
                    <button type="button" onClick={() => setWingmanTips([])}>✕</button>
                  </div>
                  {wingmanTips.map((tip, i) => (
                    <button
                      key={i}
                      type="button"
                      className="soft-panel"
                      style={{ textAlign: 'left', fontSize: '0.78rem', padding: '6px 10px' }}
                      onClick={() => { setText(tip); setWingmanTips([]); }}
                    >
                      &ldquo;{tip}&rdquo;
                    </button>
                  ))}
                </div>
              )}

              {/* Emoji Tray */}
              {showEmojiTray && (
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    padding: '12px 16px',
                    background: 'var(--bg-subtle)',
                    maxHeight: 205,
                    overflowY: 'auto'
                  }}
                >
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-soft)', marginBottom: 6 }}>
                    FREE EMOJIS
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    {(config?.freeEmojis || []).map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => setSelectedEmoji(selectedEmoji?.id === em.id ? null : em)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 10,
                          fontSize: '1.15rem',
                          background: selectedEmoji?.id === em.id ? '#ffe4e6' : '#ffffff',
                          border: selectedEmoji?.id === em.id ? '1.5px solid #e11d48' : '1px solid var(--border)'
                        }}
                        title={em.label}
                      >
                        {em.symbol}
                      </button>
                    ))}
                  </div>

                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', marginBottom: 6 }}>
                    PAID EMOJI PACKS (CAD)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(config?.paidEmojiPacks || []).map((pack) => {
                      const owned = ownedPacks.has(pack.id);
                      return (
                        <div
                          key={pack.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                            padding: '8px 12px',
                            borderRadius: 12,
                            background: '#ffffff',
                            border: '1px solid var(--border)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{pack.name}</span>
                            {pack.emojis.map((em) => (
                              <button
                                key={em.id}
                                type="button"
                                disabled={!owned}
                                onClick={() => setSelectedEmoji(selectedEmoji?.id === em.id ? null : { ...em, paid: true, packName: pack.name })}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 8,
                                  fontSize: '1.05rem',
                                  opacity: owned ? 1 : 0.45,
                                  background: selectedEmoji?.id === em.id ? '#fef3c7' : 'var(--bg-subtle)',
                                  border: selectedEmoji?.id === em.id ? '1.5px solid #d97706' : '1px solid transparent'
                                }}
                                title={owned ? em.label : `Unlock ${pack.name} ($${pack.priceCad.toFixed(2)} CAD)`}
                              >
                                {em.symbol}
                              </button>
                            ))}
                          </div>
                          {owned ? (
                            <span className="badge badge-emerald">Unlocked</span>
                          ) : (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-gold btn-sm"
                                onClick={() => quickBuyPack(pack, 'tokens')}
                              >
                                <Lock size={12} /> {pack.priceTokens} Tokens
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => quickBuyPack(pack, 'cad')}
                              >
                                ${pack.priceCad.toFixed(2)} CAD
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Input */}
              <form
                onSubmit={handleSend}
                style={{
                  padding: 12,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center'
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowEmojiTray((v) => !v)}
                  title="Toggle Emoji & Paid Emoji Tray"
                >
                  <Smile size={16} />
                </button>
                {flags.virtualTokenGifts && (
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => setShowGiftTray((v) => !v)}
                    title="Send Virtual Token Gift"
                  >
                    <Gift size={15} />
                  </button>
                )}
                {selectedEmoji && (
                  <span className="badge badge-gold" style={{ cursor: 'pointer' }} onClick={() => setSelectedEmoji(null)}>
                    {selectedEmoji.symbol} {selectedEmoji.label} ×
                  </span>
                )}
                <input
                  placeholder={`Message @${activePartner.screenName}...`}
                  value={text}
                  onChange={(e) => notifyTyping(e.target.value)}
                />
                {flags.chatVoiceVideoClips && (
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', padding: '8px 10px' }} title="Send Voice or Short Video Clip">
                    {sendingClip ? '...' : '🎙️'}
                    <input type="file" accept="audio/*,video/*" style={{ display: 'none' }} onChange={handleAttachMediaClip} />
                  </label>
                )}
                <button type="submit" className="btn btn-primary btn-sm">
                  <Send size={15} /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
