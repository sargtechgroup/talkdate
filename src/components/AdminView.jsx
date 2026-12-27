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
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../api.js';

export default function AdminView({ showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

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
  }, []);

  async function toggleSuspend(member) {
    setBusyId(member.id);
    try {
      await apiRequest(`/api/admin/users/${member.id}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ suspended: !member.suspended })
      });
      showToast(
        !member.suspended
          ? `Suspended @${member.screenName} (${member.fullName})`
          : `Restored @${member.screenName}`
      );
      loadOverview();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
        Loading Private Admin Dashboard...
      </div>
    );
  }

  if (!data) return null;

  const { stats, members, moderationLogs, billingLedger, storageMode } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="badge badge-rose">PRIVATE SITE ADMIN ONLY</span>
            <span className={`badge ${storageMode === 'azure-cosmos-mongodb' ? 'badge-emerald' : 'badge-gold'}`}>
              <Database size={12} />{' '}
              {storageMode === 'azure-cosmos-mongodb' ? 'Azure Cosmos DB (MongoDB)' : 'Local JSON Fallback'}
            </span>
          </div>
          <h2 style={{ fontSize: '1.9rem' }}>TalkDate Admin Dashboard</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Private legal names, CAD &amp; Token revenue, AI Safety Monitor logs, and account moderation.
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadOverview}>
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 700 }}>
            TOTAL MEMBERS <Users size={16} color="#e11d48" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 6 }}>{stats.totalMembers}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {stats.activeSubscribers} active $15 CAD plans • {stats.suspendedMembers} suspended
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 700 }}>
            CAD REVENUE <DollarSign size={16} color="#059669" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 6, color: '#059669' }}>
            ${stats.totalRevenueCad.toFixed(2)}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Memberships, Tokens &amp; Emojis</div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 700 }}>
            TOKENS ECOSYSTEM <Coins size={16} color="#d97706" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 6, color: '#b45309' }}>
            {stats.totalTokensInWallets}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            In wallets • {stats.totalTokensSpent} spent
          </div>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 700 }}>
            AI SAFETY LOGS <ShieldAlert size={16} color="#e11d48" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 6 }}>{stats.totalAiFlags}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Automated &amp; reported flags</div>
        </div>
      </div>

      {/* Private Members Table */}
      <div className="card" style={{ overflowX: 'auto' }}>
        <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={18} color="#e11d48" /> Members Directory (Private Legal Names — Admin Only)
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1.5px solid var(--border)', color: 'var(--text-soft)' }}>
              <th style={{ padding: '10px 8px' }}>Screen Name</th>
              <th style={{ padding: '10px 8px' }}>Legal Full Name (Private)</th>
              <th style={{ padding: '10px 8px' }}>Email</th>
              <th style={{ padding: '10px 8px' }}>Location</th>
              <th style={{ padding: '10px 8px' }}>Plan &amp; Tokens</th>
              <th style={{ padding: '10px 8px' }}>Status</th>
              <th style={{ padding: '10px 8px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '10px 8px', fontWeight: 700 }}>@{m.screenName}</td>
                <td style={{ padding: '10px 8px', color: '#be123c', fontWeight: 600 }}>{m.fullName}</td>
                <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{m.email}</td>
                <td style={{ padding: '10px 8px' }}>{m.location}</td>
                <td style={{ padding: '10px 8px' }}>
                  <span className={`badge ${m.subscriptionActive ? 'badge-emerald' : 'badge-gold'}`} style={{ marginRight: 6 }}>
                    {m.subscriptionActive ? '$15 Active' : 'Free'}
                  </span>
                  <strong>{m.tokenBalance} 🪙</strong>
                </td>
                <td style={{ padding: '10px 8px' }}>
                  <span className={`badge ${m.suspended ? 'badge-rose' : 'badge-emerald'}`}>
                    {m.suspended ? 'Suspended' : 'Active'}
                  </span>
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                  <button
                    className={`btn btn-sm ${m.suspended ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={busyId === m.id}
                    onClick={() => toggleSuspend(m)}
                  >
                    {m.suspended ? (
                      <>
                        <CheckCircle2 size={13} /> Restore
                      </>
                    ) : (
                      <>
                        <Ban size={13} /> Suspend
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* AI Safety Monitor Logs & Billing Ledger */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        <div className="card">
          <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={18} color="#e11d48" /> AI Safety Monitor Logs
          </h3>
          {moderationLogs.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No safety violations logged yet. All events &amp; chats are clean.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
              {moderationLogs.map((log) => (
                <div key={log.id} className="soft-panel" style={{ fontSize: '0.83rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <strong>{log.screenName}</strong>
                    <span className="badge badge-rose">{log.type}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>{log.reason}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)', marginTop: 4 }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DollarSign size={18} color="#059669" /> Billing &amp; Token Revenue Ledger
          </h3>
          {billingLedger.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No transactions yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
              {billingLedger.map((inv) => (
                <div
                  key={inv.id}
                  className="soft-panel"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.83rem' }}
                >
                  <div>
                    <strong>{inv.item}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      @{inv.screenName} ({inv.fullName}) • {new Date(inv.date).toLocaleDateString()}
                    </div>
                  </div>
                  <strong style={{ color: inv.tokensUsed > 0 ? '#b45309' : '#059669' }}>
                    {inv.tokensUsed > 0 ? `${inv.tokensUsed} 🪙` : `$${Number(inv.amountCad).toFixed(2)} CAD`}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
