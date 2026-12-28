import React, { useEffect, useState } from 'react';
import { ShieldAlert, Upload, FileCheck2, Scale, Video } from 'lucide-react';
import { apiRequest, uploadPhotos } from '../api.js';

export default function SupportView({ user, showToast }) {
  const [issues, setIssues] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [category, setCategory] = useState('Harassment / Bad Comment');
  const [reportedScreenName, setReportedScreenName] = useState('');
  const [description, setDescription] = useState('');
  const [videoRecordingId, setVideoRecordingId] = useState('');
  const [proofUrls, setProofUrls] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Dispute form
  const [disputeReason, setDisputeReason] = useState('');

  async function loadData() {
    try {
      const [issRes, recRes] = await Promise.all([
        apiRequest('/api/issues/mine'),
        apiRequest('/api/video-recordings/mine')
      ]);
      setIssues(issRes.issues || []);
      setRecordings(recRes.recordings || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleProofUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const urls = await uploadPhotos(files);
      setProofUrls((prev) => [...prev, ...urls].slice(0, 4));
      showToast(`Attached ${urls.length} proof file(s).`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSubmitIssue(e) {
    e.preventDefault();
    if (!description.trim()) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/issues', {
        method: 'POST',
        body: JSON.stringify({
          category,
          reportedScreenName,
          description,
          proofUrls,
          videoRecordingId
        })
      });
      setReportedScreenName('');
      setDescription('');
      setVideoRecordingId('');
      setProofUrls([]);
      showToast('Issue & proof submitted to Site Admin!');
      loadData();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitDispute(e) {
    e.preventDefault();
    if (!disputeReason.trim()) return;
    try {
      await apiRequest('/api/disputes', {
        method: 'POST',
        body: JSON.stringify({
          email: user.email,
          screenName: user.screenName,
          reason: disputeReason,
          proofUrls
        })
      });
      setDisputeReason('');
      showToast('Dispute / Appeal submitted to Site Admin for review.');
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h2 style={{ fontSize: '1.9rem' }}>Safety, Report Issues &amp; Disputes</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Report any user, attach screenshots/proof or a 7-day Video Date archive, or submit a Dispute to Site Admin.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        {/* Report an Issue with Proof */}
        <form className="card" onSubmit={handleSubmitIssue} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={19} color="#e11d48" /> Report an Issue to Admin
          </h3>

          <div className="field">
            <label>Issue Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Harassment / Bad Comment</option>
              <option>Racism / Hate Speech</option>
              <option>Inappropriate Video Date Conduct</option>
              <option>Scam / Fake Profile</option>
              <option>Billing / Token Issue</option>
              <option>Technical Bug</option>
            </select>
          </div>

          <div className="field">
            <label>Reported User Screen Name (optional)</label>
            <input
              placeholder="e.g. @ScreenName"
              value={reportedScreenName}
              onChange={(e) => setReportedScreenName(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Attach 7-Day Video Date Archive (optional)</label>
            <select value={videoRecordingId} onChange={(e) => setVideoRecordingId(e.target.value)}>
              <option value="">None</option>
              {recordings.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.eventTitle} ({r.participants.join(' & ')}) • {new Date(r.startedAt).toLocaleDateString()}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Describe What Happened</label>
            <textarea
              rows={4}
              placeholder="Explain the issue clearly so our Admin & AI Safety team can review..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Upload Proof (Screenshots / Photos — up to 4)</label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Upload Proof
                <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleProofUpload} />
              </label>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                {proofUrls.length} file(s) attached
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <FileCheck2 size={15} /> {submitting ? 'Submitting...' : 'Submit Issue & Proof to Admin'}
          </button>
        </form>

        {/* Submit a Dispute + Recent 7-Day Video Dates */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form className="card" onSubmit={handleSubmitDispute} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Scale size={19} color="#d97706" /> Submit a Dispute / Appeal
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Disagree with an AI Safety warning, billing charge, or moderation action? Send an appeal directly to Admin.
            </p>
            <textarea
              rows={3}
              placeholder="Explain why you are disputing this decision..."
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-gold btn-sm">
              Submit Dispute to Admin
            </button>
          </form>

          <div className="card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Video size={18} color="#e11d48" /> Your 7-Day Video Date Safety Archive ({recordings.length})
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-soft)', marginBottom: 10 }}>
              Video dates are automatically archived for 7 days for your safety and then permanently deleted.
            </p>
            {recordings.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No video dates recorded in the last 7 days.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recordings.map((r) => (
                  <div key={r.id} className="soft-panel" style={{ fontSize: '0.82rem' }}>
                    <strong>{r.eventTitle}</strong> • {r.participants.join(' & ')}
                    <div style={{ color: 'var(--text-soft)', fontSize: '0.74rem' }}>
                      ID: {r.id} • Expires {new Date(r.expiresAt).toLocaleDateString()} • {(r.snapshots || []).length} safety frames
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Your Submitted Issues */}
      <div className="card">
        <h3 style={{ marginBottom: 12 }}>Your Submitted Issues ({issues.length})</h3>
        {issues.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>You have not submitted any issues.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {issues.map((i) => (
              <div key={i.id} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>{i.category}</strong> {i.reportedScreenName && <span>({i.reportedScreenName})</span>}
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{i.description}</div>
                  {i.adminNote && <div style={{ fontSize: '0.8rem', color: '#059669', marginTop: 4 }}>Admin Note: {i.adminNote}</div>}
                </div>
                <span className={`badge ${i.status === 'Resolved' ? 'badge-emerald' : 'badge-gold'}`}>{i.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
