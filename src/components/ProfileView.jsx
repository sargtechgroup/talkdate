import React, { useRef, useState } from 'react';
import { Upload, Trash2, Save, Sliders, BadgeCheck, Camera, AlertTriangle, Star, Lock, Coins, Mic, Square } from 'lucide-react';
import { apiRequest, uploadPhotos, countWords } from '../api.js';
import { computeProfileStrength } from '../profileStrength.js';

export default function ProfileView({ user, config, onUserUpdate, onAccountDeleted, showToast }) {
  const [form, setForm] = useState({
    screenName: user.screenName || '',
    fullName: user.fullName || '',
    age: user.age,
    location: user.location,
    sex: user.sex,
    gender: user.gender,
    interestedInGenders: user.interestedInGenders || [],
    agePrefMin: user.agePrefMin || 18,
    agePrefMax: user.agePrefMax || 65,
    bio: user.bio || '',
    photos: user.photos || [],
    hobbies: user.hobbies || [],
    lockedPhotoUrls: user.lockedPhotoUrls || [],
    lifestyle: user.lifestyle || {},
    paused: Boolean(user.paused),
    freeTonight: Boolean(user.freeTonight),
    emailDripOptIn: user.emailDripOptIn !== false,
    valuesCard: user.valuesCard || { spirituality: '', finances: '', relocation: '', pets: '' },
    matrix: user.matrix || {
      socialEnergy: 5,
      spontaneity: 5,
      ambition: 5,
      outdoorsiness: 5,
      romance: 5
    },
    matrixWeights: user.matrixWeights || {
      socialEnergy: 2,
      spontaneity: 2,
      ambition: 2,
      outdoorsiness: 2,
      romance: 2
    }
  });
  const flags = config?.featureFlags || {};
  const [wingmanName, setWingmanName] = useState(user.wingmanEndorsement?.friendName || '');
  const [wingmanQuote, setWingmanQuote] = useState(user.wingmanEndorsement?.quote || '');
  const [videoIntroUrl, setVideoIntroUrl] = useState(user.videoIntroUrl || '');
  const [saving, setSaving] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifySent, setVerifySent] = useState(false);

  // Selfie Verification Modal
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const selfieVideoRef = useRef(null);
  const selfieStreamRef = useRef(null);

  // Self-Service Account Deletion
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // 15-Second Voice Intro Recorder
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceCountdown, setVoiceCountdown] = useState(15);
  const [voiceUrl, setVoiceUrl] = useState(user.voiceIntroUrl || '');
  const voiceRecRef = useRef(null);
  const voiceTimerRef = useRef(null);

  async function startVoiceRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(voiceTimerRef.current);
        setRecordingVoice(false);
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          if (typeof reader.result === 'string') {
            setVoiceUrl(reader.result);
            try {
              const res = await apiRequest('/api/profile/voice-intro', {
                method: 'POST',
                body: JSON.stringify({ audioDataUrl: reader.result })
              });
              onUserUpdate(res.user);
              showToast('🎙️ 15-Second Voice Intro saved to your profile!');
            } catch (err) {
              showToast(err.message);
            }
          }
        };
        reader.readAsDataURL(blob);
      };
      voiceRecRef.current = rec;
      setVoiceCountdown(15);
      setRecordingVoice(true);
      rec.start();
      voiceTimerRef.current = setInterval(() => {
        setVoiceCountdown((c) => {
          if (c <= 1) {
            if (voiceRecRef.current?.state === 'recording') voiceRecRef.current.stop();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    } catch {
      showToast('Microphone permission is needed to record your 15-second Voice Intro.');
    }
  }

  function stopVoiceRecording() {
    if (voiceRecRef.current?.state === 'recording') {
      voiceRecRef.current.stop();
    }
  }

  async function removeVoiceIntro() {
    try {
      const res = await apiRequest('/api/profile/voice-intro', {
        method: 'POST',
        body: JSON.stringify({ audioDataUrl: '' })
      });
      setVoiceUrl('');
      onUserUpdate(res.user);
      showToast('Voice Intro removed.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleRequestGoldVerify() {
    try {
      const res = await apiRequest('/api/profile/gold-verify-request', { method: 'POST' });
      onUserUpdate(res.user);
      showToast(res.message || 'Gold ID Verification requested!');
    } catch (err) {
      showToast(err.message);
    }
  }

  function handleVideoIntroUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Please choose a short clip under 4 MB (~15-30 seconds).');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      if (typeof reader.result === 'string') {
        try {
          const res = await apiRequest('/api/profile/video-intro', {
            method: 'POST',
            body: JSON.stringify({ videoDataUrl: reader.result })
          });
          setVideoIntroUrl(reader.result);
          onUserUpdate(res.user);
          showToast('🎬 30-Second Video Profile Prompt saved!');
        } catch (err) {
          showToast(err.message);
        }
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleToggleIncognito() {
    try {
      const res = await apiRequest('/api/profile/incognito', {
        method: 'POST',
        body: JSON.stringify({ enabled: !user.incognitoMode })
      });
      onUserUpdate(res.user);
      showToast(res.user.incognitoMode ? 'Incognito Mode enabled — only people you Like can see your profile.' : 'Incognito Mode turned off.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSaveWingman() {
    if (!wingmanName.trim() || !wingmanQuote.trim()) {
      showToast('Enter your friend name and short endorsement quote.');
      return;
    }
    try {
      const res = await apiRequest('/api/profile/endorsement', {
        method: 'POST',
        body: JSON.stringify({ friendName: wingmanName, quote: wingmanQuote })
      });
      onUserUpdate(res.user);
      showToast('🤝 Wingman Endorsement published to your profile!');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggle2FA() {
    try {
      const res = await apiRequest('/api/security/2fa', {
        method: 'POST',
        body: JSON.stringify({ enabled: !user.twoFactorEnabled })
      });
      onUserUpdate(res.user);
      showToast(res.user.twoFactorEnabled ? '🔐 Two-Factor Authentication enabled!' : '2FA disabled.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleRevokeSessions() {
    try {
      const res = await apiRequest('/api/security/revoke-sessions', { method: 'POST' });
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  }

  function downloadVibeCard() {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 720, 900);
    grad.addColorStop(0, '#fff1f2');
    grad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 900);
    ctx.fillStyle = '#be123c';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.fillText('TalkDate • 19+ Vibe Card', 48, 88);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(`@${user.screenName}`, 48, 175);
    ctx.fillStyle = '#475569';
    ctx.font = '26px sans-serif';
    ctx.fillText(`${user.age} • ${user.location} • ✓ Privacy-First`, 48, 222);
    ctx.fillStyle = '#be123c';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Top Hobbies:', 48, 305);
    ctx.fillStyle = '#1e293b';
    ctx.font = '24px sans-serif';
    ctx.fillText((form.hobbies || []).slice(0, 5).join(' • ') || 'Deep Talks & Live Video Dates', 48, 348);
    ctx.fillStyle = '#be123c';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Compatibility Matrix:', 48, 440);
    const dims = Object.entries(form.matrix || {});
    dims.forEach(([k, v], i) => {
      const y = 490 + i * 54;
      ctx.fillStyle = '#334155';
      ctx.font = '22px sans-serif';
      ctx.fillText(`${k}: ${v}/10`, 48, y);
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(260, y - 18, 380, 18);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(260, y - 18, (380 * Number(v || 5)) / 10, 18);
    });
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Join me on TalkDate! Use Referral Code: ${user.referralCode || 'TALKDATE'}`, 48, 810);
    ctx.fillStyle = '#059669';
    ctx.font = '22px sans-serif';
    ctx.fillText('We both get +50 Free Tokens • Sarg Tech Group (19+)', 48, 850);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `TalkDate-VibeCard-${user.screenName}.png`;
    a.click();
    showToast('Downloaded your privacy-safe Vibe Card PNG! Share it for +50 Token referrals.');
  }

  async function openSelfieCamera() {
    setShowSelfieModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      selfieStreamRef.current = stream;
      setTimeout(() => {
        if (selfieVideoRef.current) selfieVideoRef.current.srcObject = stream;
      }, 100);
    } catch {
      showToast('Camera permission needed to take a verification selfie.');
    }
  }

  function closeSelfieCamera() {
    if (selfieStreamRef.current) {
      selfieStreamRef.current.getTracks().forEach((t) => t.stop());
      selfieStreamRef.current = null;
    }
    setShowSelfieModal(false);
  }

  async function captureAndVerifySelfie() {
    const vid = selfieVideoRef.current;
    if (!vid) return;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    canvas.getContext('2d').drawImage(vid, 0, 0, 320, 240);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    try {
      const res = await apiRequest('/api/profile/verify-selfie', {
        method: 'POST',
        body: JSON.stringify({ selfieDataUrl: dataUrl })
      });
      onUserUpdate(res.user);
      closeSelfieCamera();
      showToast('✓ Selfie Verified! Your "Verified Real" badge is now live.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/account', {
        method: 'DELETE',
        body: JSON.stringify({ confirmText: deleteConfirm })
      });
      showToast('Your account and data have been permanently deleted.');
      onAccountDeleted?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSendVerify() {
    try {
      const res = await apiRequest('/api/auth/send-verification', { method: 'POST' });
      setVerifySent(true);
      if (res.previewCode) setVerifyCode(res.previewCode);
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleConfirmVerify() {
    try {
      const res = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode })
      });
      onUserUpdate(res.user);
      setVerifySent(false);
      showToast('Email verified!');
    } catch (err) {
      showToast(err.message);
    }
  }

  const minWords = config?.minBioWords || 500;
  const words = countWords(form.bio);
  const maxSlots = Number(user.maxPhotoSlots || 6);
  const extraSlotPrices = config?.extraPhotoSlotPrices || [
    { slot: 7, tokens: 50, label: 'Photo Slot #7' },
    { slot: 8, tokens: 100, label: 'Photo Slot #8' },
    { slot: 9, tokens: 150, label: 'Photo Slot #9' },
    { slot: 10, tokens: 200, label: 'Photo Slot #10' }
  ];
  const nextLockedSlot = extraSlotPrices.find((p) => p.slot === maxSlots + 1);

  async function handleUnlockNextPhotoSlot() {
    if (!nextLockedSlot) return;
    try {
      const res = await apiRequest('/api/billing/unlock-photo-slot', { method: 'POST' });
      onUserUpdate(res.user);
      showToast(`Unlocked ${nextLockedSlot.label}! You can now upload up to ${res.unlockedSlot} photos.`);
    } catch (err) {
      showToast(err.message);
    }
  }

  function setAsMainPhoto(idx) {
    if (idx === 0) return;
    setForm((prev) => {
      const copy = [...prev.photos];
      const [chosen] = copy.splice(idx, 1);
      copy.unshift(chosen);
      return { ...prev, photos: copy };
    });
    showToast('Moved to Photo #1 (Main Match Photo)! Tap Save Changes to publish.');
  }

  function movePhotoToSlot(fromIdx, toSlotOneBased) {
    const toIdx = Math.max(0, Math.min(form.photos.length - 1, Number(toSlotOneBased) - 1));
    if (fromIdx === toIdx) return;
    setForm((prev) => {
      const copy = [...prev.photos];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return { ...prev, photos: copy };
    });
  }

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const urls = await uploadPhotos(files);
      setForm((prev) => ({ ...prev, photos: [...prev.photos, ...urls].slice(0, maxSlots) }));
      showToast(`Added ${urls.length} photo(s) (up to ${maxSlots} slots). Don't forget to Save!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  function toggleHobby(h) {
    setForm((prev) => ({
      ...prev,
      hobbies: prev.hobbies.includes(h) ? prev.hobbies.filter((x) => x !== h) : [...prev.hobbies, h]
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (words < minWords) {
      showToast(`Bio must stay at least ${minWords} words (currently ${words}).`);
      return;
    }
    setSaving(true);
    try {
      const data = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(form)
      });
      onUserUpdate(data.user);
      showToast('Profile & Compatibility Matrix updated!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  }

  const strength = computeProfileStrength({ ...user, ...form, selfieVerified: user.selfieVerified, voiceIntroUrl: voiceUrl || user.voiceIntroUrl });

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.9rem' }}>Your Profile &amp; Matrix</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Manage your photo gallery, 500+ word story, hobbies, and Compatibility Matrix.
          </p>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving || words < minWords}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Profile Strength Meter (0-100%) */}
      <div className="card" style={{ background: strength.score >= 100 ? '#f0fdf4' : 'linear-gradient(135deg, #fff1f2, #fffbeb)', borderColor: strength.score >= 100 ? '#bbf7d0' : '#fde68a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <strong>Profile Strength: {strength.score}% {strength.score >= 100 ? '— Complete!' : 'Complete'}</strong>
          <span className={`badge ${strength.score >= 100 ? 'badge-emerald' : 'badge-gold'}`}>
            {strength.score >= 100 ? 'Top Discover Visibility' : 'Hit 100% for 3x More Matches'}
          </span>
        </div>
        <div className="word-meter" style={{ height: 10, marginBottom: 10 }}>
          <div
            className="word-meter-fill"
            style={{
              width: `${strength.score}%`,
              background: strength.score >= 100 ? 'var(--emerald)' : 'linear-gradient(90deg, #e11d48, #f59e0b)'
            }}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.78rem' }}>
          {strength.checks.map((c) => (
            <span
              key={c.key}
              className={`badge ${c.done ? 'badge-emerald' : 'badge-rose'}`}
              style={{ opacity: c.done ? 0.9 : 1 }}
            >
              {c.done ? '✓' : '+'} {c.label} ({c.weight}%)
            </span>
          ))}
        </div>
      </div>

      {/* 15-Second Voice Intro Audio Bio */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Mic size={17} color="#e11d48" /> 15-Second Voice Intro
          </strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Let matches hear your laugh &amp; personality before chatting or video dating.
          </div>
          {voiceUrl && (
            <audio controls src={voiceUrl} style={{ marginTop: 10, width: '100%', maxWidth: 320, height: 36 }} />
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {recordingVoice ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={stopVoiceRecording}>
              <Square size={14} /> Stop Recording (0:{String(voiceCountdown).padStart(2, '0')})
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={startVoiceRecording}>
              <Mic size={14} /> {voiceUrl ? 'Re-Record 15s Voice' : 'Record 15s Voice Intro'}
            </button>
          )}
          {voiceUrl && !recordingVoice && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={removeVoiceIntro}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Selfie Verification ("✓ Verified Real") */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <BadgeCheck size={17} color="#059669" /> Photo / Selfie Verification
          </strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {user.selfieVerified
              ? 'You have the Verified Real badge displayed on Discover & Messages.'
              : 'Take a quick live selfie to earn a ✓ Verified Real badge and boost trust.'}
          </div>
        </div>
        {user.selfieVerified ? (
          <span className="badge badge-emerald">✓ Verified Real</span>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={openSelfieCamera}>
            <Camera size={14} /> Verify with Selfie
          </button>
        )}
      </div>

      {/* #9 Gold ID + Selfie Double-Verification Tier */}
      {flags.goldIdVerification && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: '#fffbeb', borderColor: '#fde68a' }}>
          <div>
            <strong style={{ color: '#92400e' }}>Gold ID + Selfie Double-Verification</strong>
            <div style={{ fontSize: '0.82rem', color: '#78350f' }}>
              {user.goldVerified
                ? 'Your Gold Verified badge is active — highest trust tier on TalkDate!'
                : user.goldVerifyStatus === 'pending'
                ? 'Pending Site Admin approval. You will get your Gold badge shortly.'
                : 'Request Admin Gold ID review on top of your Selfie Verification for maximum match trust.'}
            </div>
          </div>
          {user.goldVerified ? (
            <span className="badge badge-gold">🛡️ Gold Verified</span>
          ) : user.goldVerifyStatus === 'pending' ? (
            <span className="badge badge-purple">Pending Review</span>
          ) : (
            <button type="button" className="btn btn-gold btn-sm" onClick={handleRequestGoldVerify}>
              Request Gold ID Badge
            </button>
          )}
        </div>
      )}

      {/* #12 30-Second Video Profile Prompt */}
      {flags.videoProfilePrompts && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <strong>30-Second Video Profile Prompt</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Upload a short 15–30s clip answering &ldquo;What&apos;s your ideal weekend?&rdquo; so matches see your real energy.
            </div>
            {videoIntroUrl && (
              <video controls playsInline src={videoIntroUrl} style={{ marginTop: 10, width: '100%', maxWidth: 280, maxHeight: 170, borderRadius: 12, background: '#111' }} />
            )}
          </div>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> {videoIntroUrl ? 'Replace Video Clip' : 'Upload 30s Clip'}
            <input type="file" accept="video/*" style={{ display: 'none' }} onChange={handleVideoIntroUpload} />
          </label>
        </div>
      )}

      {/* #14 Wingman Friend Endorsement */}
      {flags.wingmanEndorsements && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong>Wingman Friend Endorsement</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Add a genuine 1-sentence vouch from a close friend to show on your Discover card.
          </div>
          <div className="form-grid">
            <input
              placeholder="Friend's First Name (e.g. Sarah)"
              value={wingmanName}
              onChange={(e) => setWingmanName(e.target.value)}
            />
            <input
              placeholder="e.g. Best cook I know & always makes everyone laugh!"
              value={wingmanQuote}
              onChange={(e) => setWingmanQuote(e.target.value)}
            />
          </div>
          <div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSaveWingman}>
              Save Wingman Quote
            </button>
          </div>
        </div>
      )}

      {/* Option 4: Incognito / Private Browsing Mode */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: '#f8fafc', borderColor: '#cbd5e1' }}>
        <div>
          <strong>Incognito / Private Browsing Mode</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Hide your profile from everyone except people you explicitly Like. Free for Platinum VIP &amp; Executive Concierge, or 100 Tokens one-time unlock.
          </div>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${user.incognitoMode ? 'btn-primary' : 'btn-secondary'}`}
          onClick={handleToggleIncognito}
        >
          {user.incognitoMode ? 'Incognito ON' : user.incognitoUnlocked || ['platinum', 'concierge'].includes(user.subscription?.tier) ? 'Turn On Incognito' : 'Unlock (100 Tokens)'}
        </button>
      </div>

      {/* #20 Pause My Profile ("Met Someone!") Mode */}
      {flags.couplesSuccessWall && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <strong>Pause My Profile (&ldquo;Met Someone!&rdquo; Mode)</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Hide your card from Discover while keeping your current matches &amp; chats active. Click Save Changes after toggling.
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(form.paused)}
              onChange={(e) => setForm({ ...form, paused: e.target.checked })}
              style={{ width: 18, height: 18 }}
            />
            {form.paused ? 'Profile Paused' : 'Visible in Discover'}
          </label>
        </div>
      )}

      {/* #27 Free Tonight Toggle + #42 Shareable Vibe Card + #35 2FA & Sessions + #39 CASL Drip */}
      {(flags.freeTonightToggle || flags.shareableVibeCard || flags.twoFactorSessions || flags.reengagementDripEmails) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {flags.freeTonightToggle && (
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <strong>Free Tonight for Video?</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Show a live green badge on Discover (click Save Changes).</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form.freeTonight)}
                onChange={(e) => setForm({ ...form, freeTonight: e.target.checked })}
                style={{ width: 18, height: 18 }}
              />
            </div>
          )}

          {flags.shareableVibeCard && (
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <strong>My TalkDate Vibe Card</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Download a privacy-safe social card with your +50 Token code.</div>
              </div>
              <button type="button" className="btn btn-gold btn-sm" onClick={downloadVibeCard}>
                Download PNG
              </button>
            </div>
          )}

          {flags.twoFactorSessions && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong>2FA &amp; Active Sessions</strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className={`btn btn-sm ${user.twoFactorEnabled ? 'btn-primary' : 'btn-secondary'}`} onClick={handleToggle2FA}>
                  {user.twoFactorEnabled ? '2FA Enabled ✓' : 'Enable 2FA'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleRevokeSessions}>
                  Sign Out Other Devices
                </button>
              </div>
            </div>
          )}

          {flags.reengagementDripEmails && (
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <strong>Event &amp; Likes Email Alerts (CASL)</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Receive city video mixer &amp; match reminders.</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form.emailDripOptIn)}
                onChange={(e) => setForm({ ...form, emailDripOptIn: e.target.checked })}
                style={{ width: 18, height: 18 }}
              />
            </div>
          )}
        </div>
      )}

      {/* #36 Values & Life Goals Deep-Dive Card */}
      {flags.valuesLifeGoalsCards && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong>Values &amp; Life Goals Deep-Dive (Boosts Match Potential %)</strong>
          <div className="form-grid">
            <select
              value={form.valuesCard?.spirituality || ''}
              onChange={(e) => setForm({ ...form, valuesCard: { ...(form.valuesCard || {}), spirituality: e.target.value } })}
            >
              <option value="">Spirituality / Faith (Optional)</option>
              <option value="Spiritual">Spiritual</option>
              <option value="Christian">Christian</option>
              <option value="Jewish">Jewish</option>
              <option value="Muslim">Muslim</option>
              <option value="Agnostic / Atheist">Agnostic / Atheist</option>
              <option value="Open-Minded">Open-Minded</option>
            </select>
            <select
              value={form.valuesCard?.relocation || ''}
              onChange={(e) => setForm({ ...form, valuesCard: { ...(form.valuesCard || {}), relocation: e.target.value } })}
            >
              <option value="">Open to Relocating?</option>
              <option value="Rooted Locally">Rooted Locally</option>
              <option value="Open Within Canada">Open Within Canada</option>
              <option value="Open Globally">Open Globally</option>
            </select>
            <select
              value={form.valuesCard?.finances || ''}
              onChange={(e) => setForm({ ...form, valuesCard: { ...(form.valuesCard || {}), finances: e.target.value } })}
            >
              <option value="">Financial Style</option>
              <option value="Planner & Saver">Planner &amp; Saver</option>
              <option value="Balanced">Balanced</option>
              <option value="Spontaneous & Generous">Spontaneous &amp; Generous</option>
            </select>
          </div>
        </div>
      )}

      {/* Email Verification Status */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <strong>Email Verification ({user.email})</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {user.emailVerified
              ? 'Your email is verified and secured for receipts & password recovery.'
              : 'Verify your email to secure your account and receive official receipts.'}
          </div>
        </div>
        {user.emailVerified ? (
          <span className="badge badge-emerald">✓ Verified Email</span>
        ) : verifySent ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              style={{ width: 130 }}
              placeholder="6-digit code"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleConfirmVerify}>
              Confirm
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSendVerify}>
            Send Verification Code
          </button>
        )}
      </div>

      {/* Photos (Slots #1-#6 Free + Paid Slots #7-#10 @ 50/100/150/200 Credits) */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3>Profile Photos ({form.photos.length} / {maxSlots} slots)</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <strong>Photo #1</strong> is your Main Photo displayed on Matches &amp; Discover. Reorder slots 1–{maxSlots} or unlock up to 10 slots with Credits.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Add Photos
              <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handlePhotoUpload} />
            </label>
            {nextLockedSlot && (
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={handleUnlockNextPhotoSlot}
              >
                <Coins size={14} /> Unlock Slot #{nextLockedSlot.slot} ({nextLockedSlot.tokens} Credits)
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 12, marginTop: 12 }}>
          {form.photos.map((url, idx) => (
            <div
              key={url + idx}
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                border: idx === 0 ? '2px solid #e11d48' : '1px solid var(--border-strong)',
                background: 'var(--bg-subtle)',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div style={{ position: 'relative', height: 165 }}>
                <img src={url} alt={`Photo #${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <span
                  className={`badge ${idx === 0 ? 'badge-rose' : 'badge-gold'}`}
                  style={{ position: 'absolute', top: 8, left: 8, fontSize: '0.68rem' }}
                >
                  {idx === 0 ? '★ #1 Main' : `Photo #${idx + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== idx) }))}
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    background: 'rgba(31,22,38,0.78)',
                    borderRadius: '50%',
                    width: 26,
                    height: 26,
                    display: 'grid',
                    placeItems: 'center'
                  }}
                  title="Remove Photo"
                >
                  <Trash2 size={13} color="#fda4af" />
                </button>
              </div>
              <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {idx !== 0 && flags.conversationUnlockPhotos && (
                  <button
                    type="button"
                    className={`btn btn-sm ${(form.lockedPhotoUrls || []).includes(url) ? 'btn-gold' : 'btn-secondary'}`}
                    style={{ fontSize: '0.7rem', padding: '4px 8px' }}
                    onClick={() => {
                      setForm((prev) => {
                        const cur = prev.lockedPhotoUrls || [];
                        const isLocked = cur.includes(url);
                        if (!isLocked && cur.length >= 2) {
                          showToast('You can lock up to 2 private photos.');
                          return prev;
                        }
                        return {
                          ...prev,
                          lockedPhotoUrls: isLocked ? cur.filter((x) => x !== url) : [...cur, url]
                        };
                      });
                    }}
                  >
                    {(form.lockedPhotoUrls || []).includes(url) ? 'Locked (10 msgs)' : 'Lock Private'}
                  </button>
                )}
                {idx !== 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                    onClick={() => setAsMainPhoto(idx)}
                  >
                    <Star size={12} /> Set as Main (#1)
                  </button>
                )}
                <select
                  value={idx + 1}
                  onChange={(e) => movePhotoToSlot(idx, Number(e.target.value))}
                  style={{ padding: '5px 8px', fontSize: '0.76rem' }}
                  aria-label="Choose photo slot"
                >
                  {form.photos.map((_, slotIdx) => (
                    <option key={slotIdx} value={slotIdx + 1}>
                      Position #{slotIdx + 1} {slotIdx === 0 ? '(Main)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}

          {/* Show Paid Upgradeable Slots (#7 @ 50, #8 @ 100, #9 @ 150, #10 @ 200 Credits) */}
          {extraSlotPrices
            .filter((tier) => tier.slot > maxSlots)
            .map((tier) => {
              const isNext = tier.slot === maxSlots + 1;
              return (
                <div
                  key={tier.slot}
                  style={{
                    borderRadius: 14,
                    border: '1.5px dashed var(--border-strong)',
                    background: 'var(--bg-subtle)',
                    padding: 14,
                    minHeight: 205,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    gap: 8
                  }}
                >
                  <Lock size={22} color="#d97706" />
                  <strong style={{ fontSize: '0.88rem' }}>{tier.label}</strong>
                  <span className="badge badge-gold">{tier.tokens} Credits</span>
                  <button
                    type="button"
                    className={`btn btn-sm ${isNext ? 'btn-gold' : 'btn-secondary'}`}
                    disabled={!isNext}
                    onClick={handleUnlockNextPhotoSlot}
                  >
                    {isNext ? `Unlock (${tier.tokens} 🪙)` : `Unlock #${tier.slot - 1} First`}
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* Basics */}
      <div className="card">
        <h3 style={{ marginBottom: 6 }}>Identity &amp; Privacy</h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
          Only your <strong>Screen Name</strong> is shown to other users. Your <strong>Legal Full Name</strong> is
          hidden from all members and reserved strictly for site admins and credit card billing.
        </p>
        <div className="form-grid">
          <div className="field">
            <label>Public Screen Name (Visible to all members)</label>
            <input value={form.screenName} onChange={(e) => setForm({ ...form, screenName: e.target.value })} />
          </div>
          <div className="field">
            <label>Legal Full Name (Private — Admin &amp; Billing Only)</label>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="field">
            <label>Age</label>
            <input type="number" min={18} max={99} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label>Location</label>
            <select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
              {(config?.cities || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Sex</label>
            <select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
              {(config?.sexOptions || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              {(config?.genderOptions || []).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Age Preference (Min – Max)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" min={18} max={99} value={form.agePrefMin} onChange={(e) => setForm({ ...form, agePrefMin: Number(e.target.value) })} />
              <input type="number" min={18} max={99} value={form.agePrefMax} onChange={(e) => setForm({ ...form, agePrefMax: Number(e.target.value) })} />
            </div>
          </div>
        </div>
      </div>

      {/* 500-Word Bio */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3>Your Story (500+ Words)</h3>
          <span className={`badge ${words >= minWords ? 'badge-emerald' : 'badge-rose'}`}>
            {words} / {minWords} words
          </span>
        </div>
        <textarea rows={10} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      </div>

      {/* Hobbies & Matrix */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <h3 style={{ marginBottom: 10 }}>Hobbies ({form.hobbies.length} selected)</h3>
          <div className="chip-grid">
            {(config?.hobbies || []).map((h) => (
              <button
                type="button"
                key={h}
                className={`chip ${form.hobbies.includes(h) ? 'selected' : ''}`}
                onClick={() => toggleHobby(h)}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} color="#fb7185" /> Personality Matrix
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(config?.matrixDimensions || []).map((dim) => (
              <div key={dim.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  <span>{dim.lowLabel}</span>
                  <strong style={{ color: 'var(--text)' }}>{dim.label}: {form.matrix[dim.key]}/10</strong>
                  <span>{dim.highLabel}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={form.matrix[dim.key] ?? 5}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      matrix: { ...form.matrix, [dim.key]: Number(e.target.value) }
                    })
                  }
                  style={{ padding: 0, accentColor: '#e11d48' }}
                />
                {flags.matrixImportanceWeights && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, fontSize: '0.76rem' }}>
                    <span style={{ color: 'var(--text-soft)' }}>Match Weight:</span>
                    {[
                      { v: 1, label: '1× Normal' },
                      { v: 2, label: '2× Important' },
                      { v: 3, label: '3× Must-Have' }
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        className={`chip ${(form.matrixWeights?.[dim.key] ?? 2) === opt.v ? 'selected' : ''}`}
                        style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                        onClick={() =>
                          setForm({
                            ...form,
                            matrixWeights: { ...(form.matrixWeights || {}), [dim.key]: opt.v }
                          })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Self-Service Delete Account (Apple App Store & Google Play Required) */}
      {!user.isAdmin && (
        <div className="card" style={{ borderColor: '#fecdd3', background: '#fffafb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <strong style={{ color: '#be123c', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={16} /> Danger Zone — Delete Account
              </strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Permanently delete your TalkDate profile, photos, matches, and messages. This cannot be undone.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ color: '#be123c', borderColor: '#fda4af' }}
              onClick={() => setShowDeleteModal(true)}
            >
              <Trash2 size={14} /> Delete My Account
            </button>
          </div>
        </div>
      )}

      {/* Selfie Verification Modal */}
      {showSelfieModal && (
        <div className="modal-backdrop" onClick={closeSelfieCamera}>
          <div className="modal-card" style={{ maxWidth: 420, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>Live Selfie Verification</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
              Look at your camera and tap <strong>Capture &amp; Verify</strong> to earn your ✓ Verified Real badge.
            </p>
            <video
              ref={selfieVideoRef}
              autoPlay
              muted
              playsInline
              style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 16, background: '#111', marginBottom: 14 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={closeSelfieCamera}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={captureAndVerifySelfie}>
                <Camera size={15} /> Capture &amp; Verify
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Account Modal */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: '#be123c', marginBottom: 8 }}>Permanently Delete Account?</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 14 }}>
              All your profile data, matches, messages, and remaining Token balance will be permanently deleted. Type <strong>DELETE</strong> below to confirm.
            </p>
            <input
              placeholder="Type DELETE to confirm"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              style={{ marginBottom: 14 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                onClick={handleDeleteAccount}
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
