import React, { useEffect, useState } from 'react';
import { ShieldAlert, Upload, FileCheck2, Scale, Video, HelpCircle, ChevronDown } from 'lucide-react';
import { apiRequest, uploadPhotos } from '../api.js';

const FAQ_ITEMS = [
  {
    q: 'Is TalkDate strictly 19+?',
    a: 'Yes. TalkDate is strictly for adults aged 19 and older. Members must confirm they are 19+ and agree to our Terms of Service when signing up or signing in.'
  },
  {
    q: 'Can other users see my real full name?',
    a: 'No. Only your @ScreenName is visible to other members. Your Legal Full Name is strictly private and accessible only to Site Admins and credit card billing.'
  },
  {
    q: 'Why is a 500-word description required on sign up?',
    a: 'TalkDate is built for genuine, intentional dating—not shallow 3-word swiping. A 500-word story helps matches understand who you really are before your first message or video date.'
  },
  {
    q: 'How do 1 / 3 / 6 / 12-Month Plans, Tokens, and Paid Emojis work?',
    a: 'You can pay directly in CAD ($15 / $40 / $75 / $140 CAD) or buy TalkDate Tokens and redeem them for memberships or animated Paid Emoji Packs. Official printable receipts are saved for every transaction.'
  },
  {
    q: 'How do Video Dating Events and the 7-Day Safety Archive work?',
    a: 'Video Dating Events run on scheduled From → To times and auto-close when finished. Every session is monitored by our AI Safety Monitor and archived for 7 days strictly for safety review before automatic deletion.'
  },
  {
    q: 'What if someone is racist, rude, or inappropriate?',
    a: 'Our AI filter automatically blocks racist slurs, hate speech, harassment, and scams. During a video date, click "Flag to AI" for instant removal, or file a Report with proof/screenshots here and track your live Complaint Status.'
  },
  {
    q: 'How do I appeal a suspension or IP ban?',
    a: 'Use the Dispute / Appeal form on this page (or directly on the Sign-In screen if you are locked out). Site Admins review every dispute and can restore your account and IP if approved.'
  }
];

export default function SupportView({ user, showToast }) {
  const [issues, setIssues] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [category, setCategory] = useState('Harassment / Bad Comment');
  const [reportedScreenName, setReportedScreenName] = useState('');
  const [description, setDescription] = useState('');
  const [videoRecordingId, setVideoRecordingId] = useState('');
  const [proofUrls, setProofUrls] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Dispute form
  const [disputeReason, setDisputeReason] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  async function loadData() {
    try {
      const [issRes, dispRes, recRes] = await Promise.all([
        apiRequest('/api/issues/mine'),
        apiRequest('/api/disputes/mine'),
        apiRequest('/api/video-recordings/mine')
      ]);
      setIssues(issRes.issues || []);
      setDisputes(dispRes.disputes || []);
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
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h2 style={{ fontSize: '1.9rem' }}>Help Center, FAQ &amp; Safety Support</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Browse answers, report issues with proof or a 7-day Video Date archive, track complaint status, or submit a Dispute.
        </p>
      </div>

      {/* Help & FAQ Accordion */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <HelpCircle size={19} color="#e11d48" /> Frequently Asked Questions (FAQ)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="soft-panel" style={{ padding: '10px 14px' }}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textAlign: 'left'
                  }}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={16}
                    style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                  />
                </button>
                {isOpen && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 8 }}>
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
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

      {/* Live Complaint & Dispute Status Tracker */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <h3>Your Complaint &amp; Report Status ({issues.length})</h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
            Open → Under Review → Resolved
          </span>
        </div>
        {issues.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>You have not submitted any complaints or issues.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {issues.map((i) => {
              const stepPct = i.status === 'Resolved' ? 100 : i.status === 'Under Review' ? 60 : 25;
              const badgeCls =
                i.status === 'Resolved' ? 'badge-emerald' : i.status === 'Under Review' ? 'badge-purple' : 'badge-gold';
              return (
                <div key={i.id} className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong>#{i.id} • {i.category}</strong>{' '}
                      {i.reportedScreenName && <span style={{ color: '#be123c' }}>({i.reportedScreenName})</span>}
                    </div>
                    <span className={`badge ${badgeCls}`}>{i.status}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{i.description}</div>
                  <div className="word-meter" style={{ height: 6 }}>
                    <div
                      className="word-meter-fill"
                      style={{
                        width: `${stepPct}%`,
                        background: i.status === 'Resolved' ? 'var(--emerald)' : i.status === 'Under Review' ? 'var(--purple)' : 'var(--gold)'
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-soft)', flexWrap: 'wrap', gap: 6 }}>
                    <span>Submitted {new Date(i.createdAt).toLocaleString()}</span>
                    {i.videoRecordingId && <span>Attached Video ID: {i.videoRecordingId}</span>}
                    {(i.proofUrls || []).length > 0 && <span>{i.proofUrls.length} proof file(s)</span>}
                  </div>
                  {i.adminNote && (
                    <div style={{ fontSize: '0.82rem', color: '#047857', background: '#ecfdf5', padding: '6px 10px', borderRadius: 8 }}>
                      <strong>Admin Update:</strong> {i.adminNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Dispute / Appeal Status */}
      {disputes.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Your Dispute / Appeal Status ({disputes.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {disputes.map((d) => (
              <div key={d.id} className="soft-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>Dispute #{d.id}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{d.reason}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                    Submitted {new Date(d.createdAt).toLocaleString()}
                  </div>
                  {d.adminNote && (
                    <div style={{ fontSize: '0.8rem', color: '#047857', marginTop: 4 }}>Admin Decision: {d.adminNote}</div>
                  )}
                </div>
                <span className={`badge ${d.status === 'Approved' ? 'badge-emerald' : d.status === 'Denied' ? 'badge-rose' : 'badge-gold'}`}>
                  {d.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
