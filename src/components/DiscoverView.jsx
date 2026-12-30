import React, { useEffect, useState } from 'react';
import {
  Heart,
  MapPin,
  Sparkles,
  MessageCircle,
  BookOpen,
  ArrowLeft,
  SlidersHorizontal,
  BadgeCheck,
  Zap,
  Ban,
  Flame,
  Volume2,
  Lock
} from 'lucide-react';
import { apiRequest } from '../api.js';
import { computeProfileStrength } from '../profileStrength.js';

function ProfileCard({ profile, flags, onLike, onOpenStory, onOpenChat }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [canLike, setCanLike] = useState(!flags?.readBeforeLike);

  useEffect(() => {
    if (!flags?.readBeforeLike) {
      setCanLike(true);
      return;
    }
    const t = setTimeout(() => setCanLike(true), 5000);
    return () => clearTimeout(t);
  }, [flags?.readBeforeLike, profile.id]);
  const photos =
    profile.photos && profile.photos.length > 0
      ? profile.photos
      : ['https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=800&q=80'];
  const mp = profile.matchPotential;

  async function handleBlockUser(profile) {
    if (!window.confirm(`Block @${profile.screenName}? They will be immediately hidden from Discover, Chat, and Video Events.`)) {
      return;
    }
    try {
      await apiRequest(`/api/users/${profile.id}/block`, { method: 'POST' });
      setSelectedProfile(null);
      showToast(`Blocked @${profile.screenName}.`);
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  const frameClass =
    flags?.animatedProfileFrames && profile.equippedFrame
      ? `frame-${profile.equippedFrame}`
      : '';

  return (
    <div className={`profile-card ${frameClass}`}>
      <div className="photo-stage">
        <img
          src={photos[photoIdx] || photos[0]}
          alt={profile.screenName}
          onClick={() => setPhotoIdx((photoIdx + 1) % photos.length)}
          style={{ cursor: 'pointer' }}
        />
        {photos.length > 1 && (
          <div className="photo-dots">
            {photos.map((_, idx) => (
              <div
                key={idx}
                className={`photo-dot ${idx === photoIdx ? 'active' : ''}`}
                onClick={() => setPhotoIdx(idx)}
              />
            ))}
          </div>
        )}
        <div className="match-pill-overlay">
          <div className="match-pct">{mp.overall}%</div>
          <div className="match-label">{mp.tier}</div>
        </div>
        {(profile.isBoosted || profile.selfieVerified || profile.goldVerified || flags?.activeResponseBadges) && (
          <div style={{ position: 'absolute', bottom: 14, left: 14, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {profile.isBoosted && (
              <span className="badge badge-gold">
                <Zap size={11} /> Boosted
              </span>
            )}
            {profile.goldVerified && flags?.goldIdVerification && (
              <span className="badge badge-gold">Gold Verified</span>
            )}
            {profile.selfieVerified && (
              <span className="badge badge-emerald">
                <BadgeCheck size={12} /> Verified Real
              </span>
            )}
            {flags?.activeResponseBadges && (
              <span className="badge badge-purple">Active</span>
            )}
            {flags?.zeroGhostGuarantee && profile.activeThisWeek && (
              <span className="badge badge-emerald">Active This Week</span>
            )}
            {flags?.liveMoodPills && profile.liveMood?.text && (
              <span className="badge badge-rose">{profile.liveMood.text}</span>
            )}
            {flags?.freeTonightToggle && profile.freeTonight && (
              <span className="badge badge-emerald">Free Tonight</span>
            )}
            {flags?.greenFlagTrustScore && (profile.topRatedVideoDater || profile.greenFlagScore >= 85) && (
              <span className="badge badge-gold">Top-Rated Video Dater</span>
            )}
            {flags?.locationRadiusPassport && profile.distanceKm != null && (
              <span className="badge badge-purple">~{profile.distanceKm} km</span>
            )}
          </div>
        )}
        {flags?.superIntroMessages && profile.superIntro && (
          <div style={{ margin: '0 14px 8px', padding: '8px 10px', borderRadius: 10, background: '#fef3c7', border: '1px solid #fde68a', fontSize: '0.78rem', color: '#92400e' }}>
            <strong>⚡ Super-Intro Note:</strong> &ldquo;{profile.superIntro.note}&rdquo;
          </div>
        )}
      </div>

      <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <h3
              style={{ fontSize: '1.3rem', cursor: 'pointer' }}
              onClick={() => onOpenStory(profile)}
              title="Open full profile page"
            >
              @{profile.screenName}, {profile.age}
            </h3>
            <span className="badge badge-purple">{profile.gender}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: 3 }}>
            <MapPin size={14} color="#fb7185" /> {profile.location} • Sex: {profile.sex}
          </div>
        </div>

        {/* Clean Romantic Chemistry Highlight (Full 4-bar Matrix moved to Full Profile Page) */}
        <div
          style={{
            background: 'linear-gradient(135deg, #fff1f2, #fdf8f6)',
            border: '1px solid #fecdd3',
            borderRadius: 12,
            padding: '9px 12px',
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#be123c'
          }}
        >
          {mp.overall}% Chemistry •{' '}
          {mp.sharedHobbies.length > 0
            ? `Both love ${mp.sharedHobbies.slice(0, 2).join(' & ')}`
            : mp.tier}
        </div>

        {profile.incomingLikeNote && (
          <div className="soft-panel" style={{ fontSize: '0.78rem', padding: '8px 10px', background: '#fff1f2', borderColor: '#fda4af', color: '#9f1239' }}>
            <strong>Liked your {profile.incomingLikeNote.targetLabel}:</strong> &ldquo;{profile.incomingLikeNote.comment}&rdquo;
          </div>
        )}
        {profile.samePollPick && (
          <span className="badge badge-emerald" style={{ width: 'fit-content' }}>
            Same Daily Poll Pick
          </span>
        )}

        {/* Up to 3 clean hobby chips */}
        <div className="chip-grid">
          {(mp.sharedHobbies.length > 0 ? mp.sharedHobbies : profile.hobbies || [])
            .slice(0, 3)
            .map((h) => (
              <span
                key={h}
                className={`chip ${mp.sharedHobbies.includes(h) ? 'selected' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                {h}
              </span>
            ))}
        </div>

        {flags?.aiWhyYouClick && mp.aiSummary && (
          <div className="soft-panel" style={{ fontSize: '0.8rem', padding: '9px 11px', background: '#fff1f2', borderColor: '#fecdd3' }}>
            <strong style={{ color: '#be123c' }}>Why You&apos;d Click:</strong> {mp.aiSummary}
          </div>
        )}

        {flags?.wingmanEndorsements && profile.wingmanEndorsement?.quote && (
          <div className="soft-panel" style={{ fontSize: '0.8rem', padding: '8px 11px', fontStyle: 'italic' }}>
            &ldquo;{profile.wingmanEndorsement.quote}&rdquo; — <strong>{profile.wingmanEndorsement.friendName}</strong>
          </div>
        )}

        {flags?.videoProfilePrompts && profile.videoIntroUrl && (
          <video controls src={profile.videoIntroUrl} style={{ width: '100%', maxHeight: 160, borderRadius: 12, background: '#111' }} />
        )}

        {profile.voiceIntroUrl && (
          <div className="soft-panel" style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Volume2 size={15} color="#e11d48" />
            <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>15s Voice Intro</span>
            <audio controls src={profile.voiceIntroUrl} style={{ height: 28, flex: 1, minWidth: 140 }} />
          </div>
        )}

        <p
          style={{
            fontSize: '0.86rem',
            color: 'var(--text-muted)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            lineHeight: 1.5
          }}
        >
          {(profile.bio || '').slice(0, 140)}
        </p>

        <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
          <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => onOpenStory(profile)}>
            <BookOpen size={15} /> Read 500w Story
          </button>
          {profile.isMutualMatch ? (
            <button className="btn btn-gold btn-sm" style={{ flex: 1 }} onClick={() => onOpenChat(profile)}>
              <MessageCircle size={15} /> Chat Match
            </button>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={profile.likedByMe || !canLike}
              onClick={() => onLike(profile)}
              title={!canLike ? 'Read their profile for 5 seconds before liking!' : ''}
            >
              <Heart size={15} fill={profile.likedByMe ? '#fff' : 'none'} />
              {profile.likedByMe ? 'Liked' : !canLike ? 'Read First (5s)...' : 'Like & Match'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DiscoverView({ user, config, onUserUpdate, onGoToStore, onGoToProfile, onOpenChat, onRequestVideoDate, showToast }) {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [admirersData, setAdmirersData] = useState({ unlocked: false, admirers: [], unlockCostTokens: 20 });
  const [viewersData, setViewersData] = useState(null);
  const [successStories, setSuccessStories] = useState([]);
  const [nextEvent, setNextEvent] = useState(null);
  const [sparkMatch, setSparkMatch] = useState(null);
  const [dailyPoll, setDailyPoll] = useState(null);
  const [samePollOnly, setSamePollOnly] = useState(false);
  const [clubs, setClubs] = useState([]);
  const [activeClubId, setActiveClubId] = useState('');
  const [myMood, setMyMood] = useState(
    user?.liveMood && new Date(user.liveMood.expiresAt).getTime() > Date.now()
      ? user.liveMood.text
      : ''
  );
  // Zero-API-Key Match Concierge Bot state
  const [botOpen, setBotOpen] = useState(false);
  const [botInput, setBotInput] = useState('');
  const [botReply, setBotReply] = useState('');
  const [botMatches, setBotMatches] = useState([]);
  const [botQuickPrompts, setBotQuickPrompts] = useState([
    'Find verified dog lovers near me',
    'Who is free tonight for video?',
    'Matches 25 to 35 in Toronto',
    'Give me profile tips to get more matches'
  ]);
  const [botBusy, setBotBusy] = useState(false);

  async function loadClubs() {
    try {
      const res = await apiRequest('/api/clubs');
      setClubs(res.clubs || []);
    } catch {
      // ignore
    }
  }

  async function handleToggleClub(clubId) {
    try {
      const res = await apiRequest(`/api/clubs/${clubId}/toggle`, { method: 'POST' });
      if (res.user) onUserUpdate?.(res.user);
      showToast(res.joined ? 'Joined club!' : 'Left club.');
      loadClubs();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSetMood(moodText) {
    const nextMood = myMood === moodText ? '' : moodText;
    try {
      const res = await apiRequest('/api/profile/mood', {
        method: 'POST',
        body: JSON.stringify({ mood: nextMood })
      });
      setMyMood(nextMood);
      if (res.user) onUserUpdate?.(res.user);
      showToast(nextMood ? `24h Vibe set: "${nextMood}"` : '24h Vibe cleared.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleAskMatchBot(promptText) {
    const q = String(promptText ?? botInput).trim();
    if (!q) return;
    setBotBusy(true);
    setBotOpen(true);
    try {
      const res = await apiRequest('/api/matchbot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: q })
      });
      setBotReply(res.reply || '');
      setBotMatches(res.matches || []);
      if (Array.isArray(res.quickPrompts)) setBotQuickPrompts(res.quickPrompts);
      setBotInput('');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBotBusy(false);
    }
  }

  const profileStrength = computeProfileStrength(user);

  async function loadDailyPoll() {
    try {
      const res = await apiRequest('/api/daily-poll');
      setDailyPoll(res);
    } catch {
      // ignore
    }
  }

  async function handleVotePoll(choice) {
    try {
      const res = await apiRequest('/api/daily-poll/vote', {
        method: 'POST',
        body: JSON.stringify({ choice })
      });
      setDailyPoll({ poll: res.poll, myAnswer: res.myAnswer, stats: res.stats });
      if (res.user) onUserUpdate?.(res.user);
      showToast('Vote saved! Tap "Show My Matches" to filter singles who picked the same answer.');
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadNextEvent() {
    try {
      const res = await apiRequest('/api/video-events');
      const liveOrUp = (res.events || []).filter((e) => e.status === 'LIVE NOW' || e.status === 'UPCOMING');
      setNextEvent(liveOrUp[0] || null);
    } catch {
      // ignore
    }
  }

  async function handleRsvpNextEvent() {
    if (!nextEvent) return;
    try {
      const res = await apiRequest(`/api/video-events/${nextEvent.id}/rsvp`, { method: 'POST' });
      setNextEvent(res.event);
      showToast(res.rsvped ? `Confirmed RSVP for "${nextEvent.title}"! We'll alert you 1h & 10m before start.` : 'RSVP removed.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadViewers() {
    try {
      const res = await apiRequest('/api/profile/viewers');
      setViewersData(res);
    } catch {
      // ignore
    }
  }

  async function handleUnlockViewers() {
    try {
      const res = await apiRequest('/api/billing/unlock-viewers', { method: 'POST' });
      onUserUpdate?.(res.user);
      showToast('👀 Unlocked "Who Viewed My Profile" for 7 days!');
      loadViewers();
    } catch (err) {
      showToast(err.message);
    }
  }

  function openProfileStory(profile) {
    setSelectedProfile(profile);
    setSelectedPhotoIdx(0);
    if (profile?.id) {
      apiRequest(`/api/profile/${profile.id}/view`, { method: 'POST' }).catch(() => {});
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('profile', profile.id);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore URL update issues
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeProfilePage() {
    setSelectedProfile(null);
    setSelectedPhotoIdx(0);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('profile');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore URL update issues
    }
  }
  const flags = config?.featureFlags || {};
  const [filters, setFilters] = useState({
    minAge: 19,
    maxAge: 60,
    location: '',
    sex: '',
    gender: '',
    hobby: '',
    minMatch: 0,
    dealbreakerNonSmoker: false,
    dealbreakerVerified: false,
    dealbreakerSameGoal: false,
    dealbreakerWantsKids: false,
    freeTonightOnly: false,
    maxDistanceKm: '',
    travelCity: ''
  });

  async function handleSuperIntro(profile) {
    const note = window.prompt(`Send a priority Super-Intro note to @${profile.screenName} (20 Tokens):`);
    if (!note || !note.trim()) return;
    try {
      const res = await apiRequest('/api/discover/super-intro', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: profile.id, note })
      });
      onUserUpdate?.(res.user);
      showToast(`⚡ Super-Intro sent to @${profile.screenName}!`);
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadAdmirers() {
    try {
      const res = await apiRequest('/api/likes/received');
      setAdmirersData(res);
    } catch {
      // ignore
    }
    loadViewers();
    loadNextEvent();
    loadDailyPoll();
    loadClubs();
  }

  async function handleDailyCheckIn() {
    try {
      const res = await apiRequest('/api/rewards/checkin', { method: 'POST' });
      if (res.user) onUserUpdate?.(res.user);
      if (res.alreadyCheckedIn) {
        showToast(`Already checked in today! Current streak: Day ${res.streak}/7.`);
      } else if (res.awardedTokens > 0) {
        showToast(`🔥 7-Day Streak Completed! You earned +${res.awardedTokens} Free Tokens!`);
      } else {
        showToast(`🔥 Checked in! Streak: Day ${res.streak}/7 (+5 Free Tokens on Day 7).`);
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleRevealLikes() {
    try {
      const res = await apiRequest('/api/billing/reveal-likes', { method: 'POST' });
      if (res.user) onUserUpdate?.(res.user);
      showToast('🔓 Who Liked You unlocked for 7 days!');
      loadAdmirers();
    } catch (err) {
      showToast(err.message);
      onGoToStore?.();
    }
  }

  async function loadProfiles(activeFilters = filters) {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== 0 && v !== null) qs.set(k, String(v));
      });
      const data = await apiRequest(`/api/discover?${qs.toString()}`);
      const loaded = data.profiles || [];
      setProfiles(loaded);
      try {
        const urlProfileId = new URL(window.location.href).searchParams.get('profile');
        if (urlProfileId) {
          const found = loaded.find((p) => p.id === urlProfileId);
          if (found) setSelectedProfile(found);
        }
      } catch {
        // ignore URL parsing issues
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfiles();
    loadAdmirers();
    apiRequest('/api/success-stories')
      .then((res) => setSuccessStories(res.stories || []))
      .catch(() => {});
  }, []);

  async function handleLike(profile) {
    try {
      const res = await apiRequest('/api/likes', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: profile.id })
      });
      if (res.mutualMatch) {
        setSparkMatch(profile);
      } else {
        showToast(`Sent a Like to @${profile.screenName}!`);
      }
      if (selectedProfile && selectedProfile.id === profile.id) {
        setSelectedProfile({
          ...selectedProfile,
          likedByMe: true,
          isMutualMatch: Boolean(res.mutualMatch)
        });
      }
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleLikeWithComment(profile, targetType, targetLabel) {
    const comment = window.prompt(
      `Reply to @${profile.screenName}'s ${targetLabel} with a quick icebreaker:`
    );
    if (comment === null || !comment.trim()) return;
    try {
      const res = await apiRequest('/api/likes', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: profile.id,
          targetType,
          targetLabel,
          comment: comment.trim()
        })
      });
      if (res.mutualMatch) {
        setSparkMatch(profile);
      } else {
        showToast(`Sent your Like + comment on ${targetLabel} to @${profile.screenName}!`);
      }
      if (selectedProfile && selectedProfile.id === profile.id) {
        setSelectedProfile({
          ...selectedProfile,
          likedByMe: true,
          isMutualMatch: Boolean(res.mutualMatch)
        });
      }
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBlockUser(profile) {
    if (!window.confirm(`Block @${profile.screenName}? They will be immediately hidden from Discover, Chat, and Video Events.`)) {
      return;
    }
    try {
      await apiRequest(`/api/users/${profile.id}/block`, { method: 'POST' });
      closeProfilePage();
      showToast(`Blocked @${profile.screenName}.`);
      loadProfiles();
    } catch (err) {
      showToast(err.message);
    }
  }

  const sparkOverlay = sparkMatch ? (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2200,
        background: 'radial-gradient(circle at 50% 35%, rgba(225, 29, 72, 0.92), rgba(31, 22, 38, 0.94))',
        display: 'grid',
        placeItems: 'center',
        padding: 20
      }}
      onClick={() => setSparkMatch(null)}
    >
      <div
        className="card spark-celebration-card"
        style={{
          maxWidth: 460,
          width: '100%',
          textAlign: 'center',
          padding: '32px 24px',
          background: '#fff'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="badge badge-rose" style={{ marginBottom: 10, fontSize: '0.78rem' }}>
          IT&apos;S A SPARK!
        </span>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '14px 0 18px' }}>
          <img
            src={user?.photos?.[0] || 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=240&q=80'}
            alt={user?.screenName}
            style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '4px solid #fff', boxShadow: '0 8px 24px rgba(0,0,0,0.16)', marginRight: -16 }}
          />
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg, #f43f5e, #be123c)', display: 'grid', placeItems: 'center', zIndex: 2, border: '3px solid #fff' }}>
            <Heart size={20} fill="#fff" color="#fff" />
          </div>
          <img
            src={sparkMatch.photos?.[0] || 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=240&q=80'}
            alt={sparkMatch.screenName}
            style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '4px solid #fff', boxShadow: '0 8px 24px rgba(0,0,0,0.16)', marginLeft: -16 }}
          />
        </div>
        <h2 style={{ fontSize: '1.65rem', marginBottom: 6 }}>
          You &amp; @{sparkMatch.screenName} Matched!
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 22 }}>
          <strong>{sparkMatch.matchPotential?.overall || 85}% Chemistry</strong> — start talking face-to-face right now or send your first message!
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {onRequestVideoDate && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const id = sparkMatch.id;
                setSparkMatch(null);
                onRequestVideoDate(id);
              }}
            >
              Start a 5-Min Video Date Now
            </button>
          )}
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              const p = sparkMatch;
              setSparkMatch(null);
              closeProfilePage();
              onOpenChat(p);
            }}
          >
            <MessageCircle size={16} /> Send First Message
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSparkMatch(null)}>
            Keep Browsing
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // Full-Page Member Profile View (replaces the old modal)
  if (selectedProfile) {
    const sp = selectedProfile;
    const spPhotos =
      sp.photos && sp.photos.length > 0
        ? sp.photos
        : ['https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=1000&q=80'];
    const spMp = sp.matchPotential || { overall: 0, tier: 'Match', breakdown: {}, highlights: [], sharedHobbies: [] };
    const spFrameClass = flags?.animatedProfileFrames && sp.equippedFrame ? `frame-${sp.equippedFrame}` : '';
    const spLife = sp.lifestyle || {};
    const spValues = sp.valuesCard || {};
    const hasValues = spValues.spirituality || spValues.relocation || spValues.finances;
    const heroPhoto = spPhotos[selectedPhotoIdx] || spPhotos[0];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={closeProfilePage}>
            <ArrowLeft size={16} /> Back to Discover
          </button>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-rose" style={{ fontSize: '0.86rem', padding: '7px 14px' }}>
              {spMp.overall}% Match • {spMp.tier}
            </span>
            {sp.isMutualMatch ? (
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => {
                  const p = sp;
                  closeProfilePage();
                  onOpenChat(p);
                }}
              >
                <MessageCircle size={15} /> Open Chat
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={sp.likedByMe}
                onClick={() => handleLike(sp)}
              >
                <Heart size={15} fill={sp.likedByMe ? '#fff' : 'none'} />
                {sp.likedByMe ? 'Liked' : `Like @${sp.screenName}`}
              </button>
            )}
          </div>
        </div>

        {/* Hero Photo Gallery */}
        <div className={`card ${spFrameClass}`} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', background: '#f8eff2' }}>
            {(() => {
              const isLockedPhoto =
                flags.conversationUnlockPhotos &&
                (sp.lockedPhotoUrls || []).includes(heroPhoto) &&
                !sp.privatePhotosUnlocked;
              return (
                <>
                  <img
                    src={heroPhoto}
                    alt={sp.screenName}
                    style={{
                      width: '100%',
                      height: 440,
                      maxHeight: '62vh',
                      objectFit: 'cover',
                      display: 'block',
                      filter: isLockedPhoto ? 'blur(22px)' : 'none'
                    }}
                  />
                  {isLockedPhoto && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(31,22,38,0.45)',
                        color: '#fff',
                        textAlign: 'center',
                        padding: 20
                      }}
                    >
                      <Lock size={34} style={{ marginBottom: 8 }} />
                      <strong style={{ fontSize: '1.1rem' }}>Private Photo Locked</strong>
                      <div style={{ fontSize: '0.86rem', opacity: 0.92, marginTop: 4 }}>
                        Unlocks after 10 messages or 1 Video Date ({sp.conversationMsgCount || 0}/10)
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleLikeWithComment(sp, 'photo', `Photo #${selectedPhotoIdx + 1}`)}
              style={{ position: 'absolute', top: 14, right: 14, boxShadow: '0 8px 20px rgba(0,0,0,0.2)' }}
            >
              <Heart size={14} fill="#fff" /> Heart Photo #{selectedPhotoIdx + 1} + Comment
            </button>
            <div style={{ position: 'absolute', bottom: 14, left: 14, right: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ background: 'rgba(255,255,255,0.94)', padding: '10px 16px', borderRadius: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                <h1 style={{ fontSize: '1.75rem', margin: 0, lineHeight: 1.15 }}>
                  @{sp.screenName}, {sp.age}
                </h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
                  <MapPin size={14} color="#e11d48" /> {sp.location} • {sp.gender} • {sp.sex}
                  {flags.locationRadiusPassport && sp.distanceKm != null ? ` • ~${sp.distanceKm} km away` : ''}
                </div>
              </div>
              <div className="match-pill-overlay" style={{ position: 'static' }}>
                <div className="match-pct">{spMp.overall}%</div>
                <div className="match-label">{spMp.tier}</div>
              </div>
            </div>
          </div>

          {spPhotos.length > 1 && (
            <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
              {spPhotos.map((url, idx) => (
                <button
                  key={url + idx}
                  type="button"
                  onClick={() => setSelectedPhotoIdx(idx)}
                  style={{
                    padding: 0,
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: idx === selectedPhotoIdx ? '3px solid #e11d48' : '2px solid var(--border)',
                    width: 84,
                    height: 84,
                    flexShrink: 0,
                    cursor: 'pointer'
                  }}
                >
                  <img src={url} alt={`${sp.screenName} photo ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Identity Badges, Voice/Video Prompts, Wingman & Super-Intro */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {sp.isBoosted && (
              <span className="badge badge-gold">
                <Zap size={12} /> Boosted
              </span>
            )}
            {sp.goldVerified && flags?.goldIdVerification && (
              <span className="badge badge-gold">Gold Verified</span>
            )}
            {sp.selfieVerified && (
              <span className="badge badge-emerald">
                <BadgeCheck size={13} /> Verified Real
              </span>
            )}
            {flags?.activeResponseBadges && (
              <span className="badge badge-purple">Active</span>
            )}
            {flags?.zeroGhostGuarantee && profile.activeThisWeek && (
              <span className="badge badge-emerald">Active This Week</span>
            )}
            {flags?.liveMoodPills && profile.liveMood?.text && (
              <span className="badge badge-rose">{profile.liveMood.text}</span>
            )}
            {flags?.freeTonightToggle && sp.freeTonight && (
              <span className="badge badge-emerald">Free Tonight</span>
            )}
            {flags?.greenFlagTrustScore && (sp.topRatedVideoDater || sp.greenFlagScore >= 85) && (
              <span className="badge badge-gold">Top-Rated Video Dater</span>
            )}
            {(spMp.highlights || []).map((hl) => (
              <span key={hl} className="badge badge-emerald">{hl}</span>
            ))}
          </div>

          {flags.superIntroMessages && sp.superIntro && (
            <div className="soft-panel" style={{ background: '#fef3c7', borderColor: '#fde68a', fontSize: '0.9rem', color: '#92400e' }}>
              <strong>Super-Intro Note:</strong> &ldquo;{sp.superIntro.note}&rdquo;
            </div>
          )}

          {flags.wingmanEndorsements && sp.wingmanEndorsement?.quote && (
            <div className="soft-panel" style={{ background: '#fff1f2', borderColor: '#fecdd3', fontSize: '0.9rem', fontStyle: 'italic' }}>
              &ldquo;{sp.wingmanEndorsement.quote}&rdquo;{' '}
              <strong style={{ fontStyle: 'normal', color: '#be123c' }}>
                — Vouched by {sp.wingmanEndorsement.friendName || 'Best Friend'}
              </strong>
            </div>
          )}

          {(sp.voiceIntroUrl || (flags.videoProfilePrompts && sp.videoIntroUrl)) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              {sp.voiceIntroUrl && (
                <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Volume2 size={15} color="#e11d48" /> 15-Second Voice Intro
                  </strong>
                  <audio controls src={sp.voiceIntroUrl} style={{ width: '100%', height: 36 }} />
                </div>
              )}
              {flags.videoProfilePrompts && sp.videoIntroUrl && (
                <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong style={{ fontSize: '0.84rem' }}>30-Second Video Profile Prompt</strong>
                  <video controls playsInline src={sp.videoIntroUrl} style={{ width: '100%', maxHeight: 240, borderRadius: 12, background: '#111' }} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Two-Column Full Story & Compatibility Matrix */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, alignItems: 'start' }}>
          {/* Full 500+ Word Story with Hinge-style paragraph reactions */}
          <div className="card">
            <h2 style={{ fontSize: '1.35rem', color: '#be123c', marginBottom: 12 }}>
              @{sp.screenName}&apos;s Full Story
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {(sp.bio || 'This member is completing their 500-word story.')
                .split(/\n\s*\n/)
                .filter(Boolean)
                .map((para, pIdx) => (
                  <div
                    key={pIdx}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <p style={{ color: 'var(--text)', fontSize: '0.96rem', lineHeight: 1.75, margin: 0 }}>
                      {para}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                        onClick={() => handleLikeWithComment(sp, 'quote', `Story Paragraph #${pIdx + 1}`)}
                      >
                        <Heart size={12} color="#e11d48" /> Like Quote + Comment
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Compatibility Matrix, Hobbies & Lifestyle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3 style={{ fontSize: '1.2rem', color: '#be123c' }}>Compatibility Matrix Breakdown</h3>
              {flags.aiWhyYouClick && spMp.aiSummary && (
                <div className="soft-panel" style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: '#be123c' }}>Why You&apos;d Click:</strong> {spMp.aiSummary}
                </div>
              )}
              {[
                { label: 'Hobbies', val: spMp.breakdown?.hobbies ?? 0 },
                { label: 'Personality Matrix', val: spMp.breakdown?.matrix ?? 0 },
                { label: 'Lifestyle & Values', val: spMp.breakdown?.lifestyle ?? 0 },
                { label: 'Age / Loc / Prefs', val: spMp.breakdown?.demographics ?? 0 }
              ].map((row) => (
                <div className="meter-row" key={row.label}>
                  <span style={{ width: 124 }}>{row.label}</span>
                  <div className="meter-bar">
                    <div style={{ width: `${row.val}%` }} />
                  </div>
                  <strong style={{ width: 38, textAlign: 'right', color: 'var(--text)' }}>{row.val}%</strong>
                </div>
              ))}
            </div>

            {(sp.hobbies || []).length > 0 && (
              <div className="card">
                <h3 style={{ fontSize: '1.15rem', marginBottom: 10 }}>Hobbies &amp; Interests</h3>
                <div className="chip-grid">
                  {sp.hobbies.map((h) => {
                    const isShared = (spMp.sharedHobbies || []).includes(h);
                    return (
                      <span key={h} className={`chip ${isShared ? 'selected' : ''}`}>
                        {h}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="card">
              <h3 style={{ fontSize: '1.15rem', marginBottom: 10 }}>Lifestyle &amp; Values</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, fontSize: '0.86rem' }}>
                {spLife.relationshipGoal && (
                  <div className="soft-panel"><strong>Goal:</strong><br />{spLife.relationshipGoal}</div>
                )}
                {spLife.communicationStyle && (
                  <div className="soft-panel"><strong>Communication:</strong><br />{spLife.communicationStyle}</div>
                )}
                {spLife.loveLanguage && (
                  <div className="soft-panel"><strong>Love Language:</strong><br />{spLife.loveLanguage}</div>
                )}
                {spLife.pets && (
                  <div className="soft-panel"><strong>Pets:</strong><br />{spLife.pets}</div>
                )}
                {spLife.kids && (
                  <div className="soft-panel"><strong>Kids:</strong><br />{spLife.kids}</div>
                )}
                {spLife.smoking && (
                  <div className="soft-panel"><strong>Smoking:</strong><br />{spLife.smoking}</div>
                )}
                {spLife.drinking && (
                  <div className="soft-panel"><strong>Drinking:</strong><br />{spLife.drinking}</div>
                )}
                {spLife.activityLevel && (
                  <div className="soft-panel"><strong>Activity:</strong><br />{spLife.activityLevel}</div>
                )}
                {hasValues && spValues.spirituality && (
                  <div className="soft-panel"><strong>Spirituality:</strong><br />{spValues.spirituality}</div>
                )}
                {hasValues && spValues.relocation && (
                  <div className="soft-panel"><strong>Relocation:</strong><br />{spValues.relocation}</div>
                )}
                {hasValues && spValues.finances && (
                  <div className="soft-panel"><strong>Finances:</strong><br />{spValues.finances}</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-secondary" onClick={closeProfilePage}>
            <ArrowLeft size={16} /> Back to Discover
          </button>
          {sp.isMutualMatch ? (
            <button
              type="button"
              className="btn btn-gold"
              style={{ flex: 1, minWidth: 180 }}
              onClick={() => {
                const p = sp;
                closeProfilePage();
                onOpenChat(p);
              }}
            >
              <MessageCircle size={16} /> Open Chat with @{sp.screenName}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, minWidth: 180 }}
              disabled={sp.likedByMe}
              onClick={() => handleLike(sp)}
            >
              <Heart size={16} fill={sp.likedByMe ? '#fff' : 'none'} />
              {sp.likedByMe ? `Liked @${sp.screenName}` : `Like @${sp.screenName}`}
            </button>
          )}
          {flags.superIntroMessages && !sp.likedByMe && (
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => handleSuperIntro(sp)}
            >
              Super-Intro (20 Tokens)
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            style={{ color: '#be123c', borderColor: '#fecdd3' }}
            onClick={() => handleBlockUser(sp)}
          >
            <Ban size={15} /> Block User
          </button>
        </div>
        {sparkOverlay}
      </div>
    );
  }

  return (
    <div>
      {sparkOverlay}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: '1.75rem' }}>Discover Matches</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Ranked by your Compatibility Matrix
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            className={`btn btn-sm ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={14} /> {showFilters ? 'Hide Filters' : 'Filters'}
          </button>
          <span className="badge badge-rose">{profiles.length} Matches</span>
        </div>
      </div>

      {/* Preview Mode Reminder Banner (Option 2) */}
      {user?.bioCompleted === false && (
        <div className="soft-panel" style={{ marginBottom: 14, background: '#fffbeb', borderColor: '#fde68a', fontSize: '0.84rem', color: '#92400e' }}>
          <strong>Preview Mode Active:</strong> Browse your matches freely! Complete your 500-word story in <strong>My Profile &amp; Matrix</strong> to unlock Likes &amp; Messaging.
        </div>
      )}

      {/* Profile Strength Meter Banner (Compact, shown until 100%) */}
      {profileStrength.score < 100 && (
        <div className="card" style={{ marginBottom: 14, padding: '12px 16px', background: 'linear-gradient(135deg, #fff1f2, #fffbeb)', borderColor: '#fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: 5 }}>
              Profile {profileStrength.score}% Complete — {profileStrength.missingItems[0]?.label} to get 3x more matches
            </div>
            <div className="word-meter" style={{ height: 7 }}>
              <div className="word-meter-fill" style={{ width: `${profileStrength.score}%`, background: 'linear-gradient(90deg, #e11d48, #f59e0b)' }} />
            </div>
          </div>
          {onGoToProfile && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onGoToProfile}>
              Complete Profile →
            </button>
          )}
        </div>
      )}

      {/* Match Concierge Bot (100% Local — Zero API Keys) */}
      {flags.matchmakerBot !== false && (
        <div
          className="card"
          style={{
            marginBottom: 14,
            padding: '12px 16px',
            background: 'linear-gradient(135deg, #f5f3ff, #ffffff)',
            borderColor: '#ddd6fe'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <strong style={{ color: '#6d28d9', fontSize: '0.94rem' }}>Match Concierge — Ask for Your Ideal Match</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Instant local search &amp; profile coaching (zero wait, zero external API needed).
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setBotOpen((v) => !v)}>
              {botOpen ? 'Hide Concierge' : 'Ask Concierge'}
            </button>
          </div>
          {botOpen && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="chip-grid">
                {botQuickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    className="chip"
                    style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                    onClick={() => handleAskMatchBot(qp)}
                  >
                    {qp}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskMatchBot(botInput);
                }}
                style={{ display: 'flex', gap: 8 }}
              >
                <input
                  placeholder="e.g. Verified dog lovers in Toronto 25 to 35"
                  value={botInput}
                  onChange={(e) => setBotInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={botBusy}>
                  {botBusy ? 'Searching...' : 'Find'}
                </button>
              </form>
              {botReply && (
                <div className="soft-panel" style={{ background: '#fff', fontSize: '0.84rem', whiteSpace: 'pre-line' }}>
                  {botReply}
                </div>
              )}
              {botMatches.length > 0 && (
                <div style={{ display: 'flex', gap: 10, overflowX: 'auto' }}>
                  {botMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => openProfileStory(m)}
                      className="soft-panel"
                      style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 205, textAlign: 'left', padding: 10, background: '#fff' }}
                    >
                      <img src={m.photos?.[0]} alt={m.screenName} style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }} />
                      <div>
                        <strong style={{ fontSize: '0.84rem' }}>@{m.screenName}, {m.age}</strong>
                        <div style={{ fontSize: '0.74rem', color: '#e11d48', fontWeight: 700 }}>
                          {m.matchPotential?.overall || 0}% • {m.location}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 24-Hour Live Mood / Date-Intention Pills */}
      {flags.liveMoodPills !== false && (config?.moodIntentions || []).length > 0 && (
        <div className="card" style={{ marginBottom: 14, padding: '12px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-soft)', marginBottom: 8 }}>
            YOUR 24-HOUR DATE VIBE {myMood ? `• Active: "${myMood}"` : '(TAP TO SET)'}
          </div>
          <div className="chip-grid">
            {(config.moodIntentions || []).map((moodText) => (
              <button
                key={moodText}
                type="button"
                className={`chip ${myMood === moodText ? 'selected' : ''}`}
                style={{ fontSize: '0.76rem', padding: '5px 11px' }}
                onClick={() => handleSetMood(moodText)}
              >
                {moodText}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Private 19+ Interest Clubs */}
      {flags.interestClubs !== false && clubs.length > 0 && (
        <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
            <strong style={{ fontSize: '0.9rem' }}>Private 19+ Interest Clubs</strong>
            {activeClubId && (
              <button type="button" className="chip selected" style={{ fontSize: '0.72rem', padding: '3px 9px' }} onClick={() => setActiveClubId('')}>
                Clear Club Filter
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
            {clubs.map((club) => (
              <div key={club.id} className="soft-panel" style={{ minWidth: 215, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <strong style={{ fontSize: '0.82rem' }}>{club.name}</strong>
                  <span className="badge badge-purple" style={{ fontSize: '0.66rem' }}>{club.memberCount}</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{club.city} • {club.tag}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${club.joined ? 'btn-gold' : 'btn-secondary'}`}
                    style={{ fontSize: '0.72rem', padding: '4px 8px' }}
                    onClick={() => handleToggleClub(club.id)}
                  >
                    {club.joined ? 'Joined' : 'Join'}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${activeClubId === club.id ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ fontSize: '0.72rem', padding: '4px 8px' }}
                    onClick={() => setActiveClubId(activeClubId === club.id ? '' : club.id)}
                  >
                    {activeClubId === club.id ? 'Filtering' : 'Browse'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Fun Poll ("Today's Question") */}
      {dailyPoll?.poll && (() => {
        const total = (dailyPoll.stats?.countA || 0) + (dailyPoll.stats?.countB || 0) || 1;
        const pctA = Math.round(((dailyPoll.stats?.countA || 0) / total) * 100);
        const pctB = 100 - pctA;
        return (
          <div className="card" style={{ marginBottom: 16, padding: '14px 18px', background: '#ffffff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-purple">TODAY&apos;S CANADIAN POLL</span>
              {dailyPoll.myAnswer && (
                <button
                  type="button"
                  className={`chip ${samePollOnly ? 'selected' : ''}`}
                  style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                  onClick={() => setSamePollOnly((v) => !v)}
                >
                  {samePollOnly ? 'Showing Same Answer Only' : 'Show Singles Who Picked My Answer'}
                </button>
              )}
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 10 }}>{dailyPoll.poll.question}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              {[
                { key: 'A', label: dailyPoll.poll.optionA, pct: pctA },
                { key: 'B', label: dailyPoll.poll.optionB, pct: pctB }
              ].map((opt) => {
                const picked = dailyPoll.myAnswer === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleVotePoll(opt.key)}
                    className="soft-panel"
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      borderColor: picked ? '#e11d48' : 'var(--border)',
                      background: picked ? '#fff1f2' : 'var(--bg-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontWeight: picked ? 700 : 600,
                      fontSize: '0.86rem'
                    }}
                  >
                    <span>{picked ? '✓ ' : ''}{opt.label}</span>
                    {dailyPoll.myAnswer && <strong style={{ color: '#be123c' }}>{opt.pct}%</strong>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Option 3: Next Live Video Event FOMO Countdown & RSVP Banner */}
      {nextEvent && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            padding: '14px 18px',
            background: 'linear-gradient(135deg, #be123c, #e11d48)',
            color: '#fff',
            border: 'none',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', opacity: 0.9 }}>
              {nextEvent.status === 'LIVE NOW' ? 'LIVE RIGHT NOW' : 'NEXT LIVE VIDEO MIXER'} • {nextEvent.rsvpCount || 1} SINGLES RSVPED
            </div>
            <div style={{ fontSize: '1.08rem', fontWeight: 800 }}>{nextEvent.title}</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
              {new Date(nextEvent.startsAt).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#fff', color: '#be123c', fontWeight: 800 }}
            onClick={handleRsvpNextEvent}
          >
            {nextEvent.rsvpedByMe ? '✓ RSVPed — Going!' : "I'm Going (RSVP)"}
          </button>
        </div>
      )}

      {/* #19 Weekly Top 3 Soulmate Picks */}
      {flags.weeklySoulmatePicks && profiles.length > 0 && (
        <div className="card" style={{ marginBottom: 18, padding: 16, background: 'linear-gradient(135deg, #fff1f2, #ffffff)' }}>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 10, color: '#be123c' }}>
            🌟 Your Weekly Top 3 Soulmate Picks
          </div>
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto' }}>
            {profiles.slice(0, 3).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openProfileStory(p)}
                className="soft-panel"
                style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 210, textAlign: 'left', padding: 10 }}
              >
                <img src={p.photos?.[0]} alt={p.screenName} style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <strong style={{ fontSize: '0.86rem' }}>@{p.screenName}, {p.age}</strong>
                  <div style={{ fontSize: '0.75rem', color: '#e11d48', fontWeight: 700 }}>
                    {p.matchPotential.overall}% • {p.matchPotential.tier}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Daily Check-In Streak (+5 Free Tokens on Day 7) */}
      <div
        className="card"
        style={{
          marginBottom: 18,
          padding: '12px 16px',
          background: 'linear-gradient(135deg, #fff1f2, #fef3c7)',
          borderColor: '#fde68a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Flame size={20} color="#e11d48" />
          <div style={{ fontSize: '0.86rem' }}>
            <strong>Daily Check-In Streak: Day {user?.checkInStreak || 0}/7</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Check in daily to unlock <strong>+5 Free Tokens</strong> every 7 days!
            </div>
          </div>
        </div>
        <button className="btn btn-gold btn-sm" onClick={handleDailyCheckIn}>
          🔥 Daily Check-In
        </button>
      </div>

      {/* "Who Liked Me" Blur / Unlock Strip */}
      {admirersData.admirers.length > 0 && (
        <div className="card" style={{ marginBottom: 20, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: '0.96rem' }}>
              💘 Who Liked You ({admirersData.admirers.length})
            </strong>
            {!admirersData.unlocked && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-gold btn-sm" onClick={handleRevealLikes}>
                  <Lock size={13} /> Reveal for {admirersData.unlockCostTokens} Tokens
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => onGoToStore?.()}>
                  Unlock with $15 Plan
                </button>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
            {admirersData.admirers.map((adm) => (
              <div
                key={adm.id}
                className="soft-panel"
                style={{ minWidth: 165, textAlign: 'center', padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}
              >
                <div style={{ position: 'relative', height: 110, borderRadius: 12, overflow: 'hidden' }}>
                  <img
                    src={adm.photos?.[0]}
                    alt={adm.screenName}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: adm.blurred ? 'blur(12px) brightness(0.85)' : 'none',
                      transform: adm.blurred ? 'scale(1.12)' : 'none'
                    }}
                  />
                  <span className="badge badge-rose" style={{ position: 'absolute', bottom: 6, right: 6, fontSize: '0.68rem' }}>
                    {adm.matchPotential?.overall}%
                  </span>
                </div>
                <strong style={{ fontSize: '0.84rem' }}>
                  {adm.blurred ? 'Hidden Admirer' : `@${adm.screenName}, ${adm.age}`}
                </strong>
                {!adm.blurred && (
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                    onClick={() => {
                      handleLike(adm);
                      loadAdmirers();
                    }}
                  >
                    <Heart size={12} /> Like Back
                  </button>
                )}
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              {flags.locationRadiusPassport && (
                <>
                  <select
                    style={{ width: 'auto' }}
                    value={filters.maxDistanceKm}
                    onChange={(e) => setFilters({ ...filters, maxDistanceKm: e.target.value })}
                  >
                    <option value="">Distance: All Canada</option>
                    <option value="25">Within 25 km</option>
                    <option value="50">Within 50 km</option>
                    <option value="100">Within 100 km</option>
                    <option value="500">Within 500 km</option>
                  </select>
                  <select
                    style={{ width: 'auto' }}
                    value={filters.travelCity}
                    onChange={(e) => setFilters({ ...filters, travelCity: e.target.value })}
                  >
                    <option value="">✈️ Travel Passport: My City</option>
                    {(config?.canadianCities || []).map((c) => (
                      <option key={c} value={c}>✈️ Passport: {c}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Filter Bar so matches appear immediately! */}
      {showFilters && (
      <div className="filter-bar">
        <div className="field">
          <label>Min Age</label>
          <input
            type="number"
            min={18}
            max={99}
            value={filters.minAge}
            onChange={(e) => setFilters({ ...filters, minAge: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label>Max Age</label>
          <input
            type="number"
            min={18}
            max={99}
            value={filters.maxAge}
            onChange={(e) => setFilters({ ...filters, maxAge: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label>Location</label>
          <input
            placeholder="e.g. Toronto, BC..."
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
          />
        </div>
        <div className="field">
          <label>Sex</label>
          <select value={filters.sex} onChange={(e) => setFilters({ ...filters, sex: e.target.value })}>
            <option value="">Any Sex</option>
            {(config?.sexOptions || []).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Gender</label>
          <select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
            <option value="">Any Gender</option>
            {(config?.genderOptions || []).map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Hobby</label>
          <select value={filters.hobby} onChange={(e) => setFilters({ ...filters, hobby: e.target.value })}>
            <option value="">Any Hobby</option>
            {(config?.hobbies || []).map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Hard Dealbreakers (Auto-hide mismatches)</label>
          <div className="chip-grid">
            {[
              { key: 'dealbreakerNonSmoker', label: '🚭 Non-Smoker Only' },
              { key: 'dealbreakerVerified', label: '✓ Verified Real Only' },
              { key: 'dealbreakerSameGoal', label: '💍 Same Relationship Goal' },
              { key: 'dealbreakerWantsKids', label: '👶 Open to Kids' },
              ...(flags.freeTonightToggle ? [{ key: 'freeTonightOnly', label: '🟢 Free Tonight (Video)' }] : [])
            ].map((db) => (
              <button
                key={db.key}
                type="button"
                className={`chip ${filters[db.key] ? 'selected' : ''}`}
                onClick={() => setFilters({ ...filters, [db.key]: !filters[db.key] })}
              >
                {db.label}
              </button>
            ))}
          </div>
        </div>
        {flags.locationRadiusPassport && (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Distance Radius &amp; Travel Passport</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <select
                style={{ width: 'auto' }}
                value={filters.maxDistanceKm}
                onChange={(e) => setFilters({ ...filters, maxDistanceKm: e.target.value })}
              >
                <option value="">Distance: All Canada</option>
                <option value="25">Within 25 km</option>
                <option value="50">Within 50 km</option>
                <option value="100">Within 100 km</option>
                <option value="500">Within 500 km</option>
              </select>
              <select
                style={{ width: 'auto' }}
                value={filters.travelCity}
                onChange={(e) => setFilters({ ...filters, travelCity: e.target.value })}
              >
                <option value="">Travel Passport: My City</option>
                {(config?.cities || config?.canadianCities || []).map((c) => (
                  <option key={c} value={c}>Passport: {c}</option>
                ))}
              </select>
            </div>
          </div>
        )}
        <div className="field" style={{ justifyContent: 'flex-end' }}>
          <button
            className="btn btn-primary"
            onClick={() => {
              loadProfiles(filters);
              setShowFilters(false);
            }}
          >
            Apply Filters
          </button>
        </div>
      </div>
      )}

      {loading ? (
        <div className="profiles-grid">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="skeleton-card" />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h3 style={{ marginBottom: 8 }}>No profiles match those filters</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Try widening your age range, city, or hobby filter.
          </p>
          <button
            className="btn btn-secondary"
            onClick={() => {
              const reset = { minAge: 18, maxAge: 65, location: '', sex: '', gender: '', hobby: '', minMatch: 0 };
              setFilters(reset);
              loadProfiles(reset);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="profiles-grid">
          {profiles
            .filter((p) => !samePollOnly || !dailyPoll?.myAnswer || p.todayPollChoice === dailyPoll.myAnswer)
            .filter((p) => !activeClubId || (p.clubIds || []).includes(activeClubId))
            .map((p) => (
              <ProfileCard
                key={p.id}
                profile={{
                  ...p,
                  samePollPick: Boolean(dailyPoll?.myAnswer && p.todayPollChoice === dailyPoll.myAnswer)
                }}
                flags={flags}
                onLike={handleLike}
                onOpenStory={openProfileStory}
                onOpenChat={onOpenChat}
              />
            ))}
        </div>
      )}

      {/* #43 "See Who Viewed My Profile" (30 Tokens / 7-Day Unlock) */}
      {flags.whoViewedMe && viewersData && (
        <div className="card" style={{ background: 'linear-gradient(135deg, #f5f3ff, #ffffff)', borderColor: '#ddd6fe' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
            <div>
              <strong style={{ color: '#6d28d9' }}>Who Viewed Your 500-Word Story ({viewersData.count})</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {viewersData.unlocked
                  ? `Unlocked until ${new Date(viewersData.unlockedUntil).toLocaleDateString()} — see every @ScreenName who read your story.`
                  : 'Curious who read your full story? Unlock every viewer for 7 days with 30 Tokens!'}
              </div>
            </div>
            {!viewersData.unlocked && (
              <button type="button" className="btn btn-gold btn-sm" onClick={handleUnlockViewers}>
                Unlock Viewers (30 Tokens / week)
              </button>
            )}
          </div>
          {viewersData.count === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>No story views yet — boost your profile to get more eyes on your story!</div>
          ) : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {(viewersData.viewers || []).map((v) => (
                <div key={v.id} className="soft-panel" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  {v.photo && !v.blurred && (
                    <img src={v.photo} alt={v.screenName} style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }} />
                  )}
                  <span style={{ filter: v.blurred ? 'blur(4px)' : 'none', fontWeight: 700 }}>
                    @{v.screenName}{v.age ? `, ${v.age}` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* #20 Couples "We Met on TalkDate" Success Wall */}
      {flags.couplesSuccessWall && successStories.length > 0 && (
        <div className="card" style={{ marginTop: 26 }}>
          <h3 style={{ marginBottom: 10 }}>💕 &ldquo;We Met on TalkDate&rdquo; Success Wall</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {successStories.map((st) => (
              <div key={st.id} className="soft-panel" style={{ fontSize: '0.85rem' }}>
                <strong style={{ color: '#be123c' }}>{st.couple}</strong> • <span style={{ color: 'var(--text-soft)' }}>{st.city}</span>
                <p style={{ marginTop: 6, color: 'var(--text-muted)' }}>&ldquo;{st.quote}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
