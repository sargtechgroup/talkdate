import React, { useState } from 'react';
import { Upload, Trash2, Save, Sliders } from 'lucide-react';
import { apiRequest, uploadPhotos, countWords } from '../api.js';

export default function ProfileView({ user, config, onUserUpdate, showToast }) {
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
    lifestyle: user.lifestyle || {},
    matrix: user.matrix || {
      socialEnergy: 5,
      spontaneity: 5,
      ambition: 5,
      outdoorsiness: 5,
      romance: 5
    }
  });
  const [saving, setSaving] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifySent, setVerifySent] = useState(false);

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

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const urls = await uploadPhotos(files);
      setForm((prev) => ({ ...prev, photos: [...prev.photos, ...urls].slice(0, 6) }));
      showToast(`Added ${urls.length} photo(s). Don't forget to Save!`);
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

      {/* Photos */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3>Profile Photos ({form.photos.length}/6)</h3>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> Add Photos
            <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handlePhotoUpload} />
          </label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
          {form.photos.map((url, idx) => (
            <div key={url + idx} style={{ position: 'relative', height: 170, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border-strong)' }}>
              <img src={url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== idx) }))}
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  background: 'rgba(0,0,0,0.72)',
                  borderRadius: '50%',
                  width: 28,
                  height: 28,
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                <Trash2 size={14} color="#fda4af" />
              </button>
            </div>
          ))}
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
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
