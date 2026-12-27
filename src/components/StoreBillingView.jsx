import React, { useState } from 'react';
import { CreditCard, CheckCircle2, Crown, Sparkles, Receipt, Coins } from 'lucide-react';
import { apiRequest } from '../api.js';

export default function StoreBillingView({ user, config, onUserUpdate, showToast }) {
  const [busyId, setBusyId] = useState(null);
  const ownedPacks = new Set(user.ownedEmojiPacks || []);
  const subActive = Boolean(user.subscription?.active);
  const subTokens = config?.subscriptionPriceTokens || 150;
  const tokenBalance = user.tokenBalance ?? 0;

  async function handleBuyTokens(bundle) {
    setBusyId(bundle.id);
    try {
      const res = await apiRequest('/api/billing/buy-tokens', {
        method: 'POST',
        body: JSON.stringify({ bundleId: bundle.id })
      });
      onUserUpdate(res.user);
      showToast(`Added +${bundle.tokens} Tokens to your wallet ($${bundle.priceCad.toFixed(2)} CAD)!`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubscribe(payWith = 'cad') {
    setBusyId(`sub-${payWith}`);
    try {
      const res = await apiRequest('/api/billing/subscribe', {
        method: 'POST',
        body: JSON.stringify({ payWith })
      });
      onUserUpdate(res.user);
      showToast(
        payWith === 'tokens'
          ? `Membership activated using ${subTokens} Tokens!`
          : 'DateFinder $15.00 CAD/month Membership activated!'
      );
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel() {
    setBusyId('cancel');
    try {
      const res = await apiRequest('/api/billing/cancel', { method: 'POST' });
      onUserUpdate(res.user);
      showToast('Monthly subscription cancelled.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleBuyPack(pack, payWith = 'cad') {
    setBusyId(`${pack.id}-${payWith}`);
    try {
      const res = await apiRequest('/api/billing/emoji-pack', {
        method: 'POST',
        body: JSON.stringify({ packId: pack.id, payWith })
      });
      onUserUpdate(res.user);
      showToast(
        payWith === 'tokens'
          ? `Unlocked "${pack.name}" for ${pack.priceTokens} Tokens!`
          : `Purchased "${pack.name}" for $${pack.priceCad.toFixed(2)} CAD!`
      );
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Header + Token Wallet Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: '1.9rem' }}>Tokens, Membership &amp; Paid Emojis</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Buy DateFinder Tokens in CAD and spend them on your monthly membership or Paid Emoji Packs.
          </p>
        </div>
        <div
          className="card"
          style={{
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'linear-gradient(135deg, #fef3c7, #fffbeb)',
            borderColor: '#fde68a'
          }}
        >
          <Coins size={24} color="#d97706" />
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>
              Your Token Balance
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#b45309', lineHeight: 1.1 }}>
              {tokenBalance} Tokens
            </div>
          </div>
        </div>
      </div>

      {/* Buy Tokens Section */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Coins size={22} color="#d97706" />
          <h3 style={{ fontSize: '1.5rem' }}>Buy DateFinder Tokens (CAD)</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {(config?.tokenBundles || []).map((bundle) => (
            <div key={bundle.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-gold">{bundle.badge}</span>
                <strong style={{ color: '#b45309', fontSize: '1.08rem' }}>
                  ${bundle.priceCad.toFixed(2)} CAD
                </strong>
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text)' }}>
                🪙 {bundle.tokens} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>Tokens</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{bundle.name}</div>
              <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>{bundle.description}</p>
              <button
                className="btn btn-gold btn-sm"
                style={{ marginTop: 'auto', width: '100%' }}
                disabled={busyId === bundle.id}
                onClick={() => handleBuyTokens(bundle)}
              >
                <CreditCard size={14} /> Buy {bundle.tokens} Tokens — ${bundle.priceCad.toFixed(2)} CAD
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* $15 CAD / Month OR 150 Tokens Membership */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #fff1f2, #fef3c7 90%)',
          borderColor: '#fecdd3',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 20,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ maxWidth: 600 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className={`badge ${subActive ? 'badge-emerald' : 'badge-rose'}`}>
              {subActive ? 'ACTIVE MEMBERSHIP' : 'INACTIVE'}
            </span>
            <span className="badge badge-gold">$15.00 CAD / mo OR {subTokens} Tokens</span>
          </div>
          <h3 style={{ fontSize: '1.55rem', marginBottom: 8 }}>DateFinder All-Access Plan</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 12 }}>
            Full Compatibility Matrix Match Potential %, unlimited 1-on-1 chat, and live Face-to-Face Video Dating Events.
          </p>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--text)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={15} color="#059669" /> Matrix Matching
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={15} color="#059669" /> Live Video Dating Events
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={15} color="#059669" /> Unlimited Messaging
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#b45309' }}>
            $15.00 CAD <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>or {subTokens} Tokens</span>
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {subActive ? (
              <>
                <button
                  className="btn btn-gold btn-sm"
                  onClick={() => handleSubscribe('tokens')}
                  disabled={busyId === 'sub-tokens'}
                >
                  <Coins size={15} /> Extend 1 Mo ({subTokens} Tokens)
                </button>
                <button className="btn btn-secondary btn-sm" onClick={handleCancel} disabled={busyId === 'cancel'}>
                  Cancel Auto-Renew
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-gold"
                  onClick={() => handleSubscribe('tokens')}
                  disabled={busyId === 'sub-tokens'}
                >
                  <Coins size={16} /> Pay {subTokens} Tokens
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => handleSubscribe('cad')}
                  disabled={busyId === 'sub-cad'}
                >
                  <CreditCard size={16} /> Pay $15.00 CAD/mo
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Paid Emoji Store */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Crown size={22} color="#d97706" />
          <h3 style={{ fontSize: '1.5rem' }}>Paid Emoji Packs (CAD or Tokens)</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 18 }}>
          {(config?.paidEmojiPacks || []).map((pack) => {
            const owned = ownedPacks.has(pack.id);
            return (
              <div
                key={pack.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  borderColor: owned ? 'rgba(5,150,105,0.4)' : 'var(--border)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-gold">{pack.badge}</span>
                  <strong style={{ color: '#b45309', fontSize: '0.96rem' }}>
                    {pack.priceTokens} Tokens • ${pack.priceCad.toFixed(2)} CAD
                  </strong>
                </div>

                <div>
                  <h4 style={{ fontSize: '1.15rem', marginBottom: 4 }}>{pack.name}</h4>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{pack.description}</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {pack.emojis.map((em) => (
                    <div
                      key={em.id}
                      style={{
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        padding: '10px 6px',
                        textAlign: 'center'
                      }}
                    >
                      <div className={`effect-${em.effect}`} style={{ fontSize: '1.55rem' }}>
                        {em.symbol}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {em.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                  {owned ? (
                    <div className="badge badge-emerald" style={{ width: '100%', justifyContent: 'center', padding: 10 }}>
                      <CheckCircle2 size={15} /> Owned &amp; Ready in Chat &amp; Video Dates
                    </div>
                  ) : (
                    <>
                      <button
                        className="btn btn-gold btn-sm"
                        style={{ flex: 1 }}
                        disabled={busyId === `${pack.id}-tokens`}
                        onClick={() => handleBuyPack(pack, 'tokens')}
                      >
                        <Coins size={14} /> {pack.priceTokens} Tokens
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        disabled={busyId === `${pack.id}-cad`}
                        onClick={() => handleBuyPack(pack, 'cad')}
                      >
                        <Sparkles size={14} /> ${pack.priceCad.toFixed(2)} CAD
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Billing & Token History */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Receipt size={18} color="#e11d48" /> Private Billing &amp; Token History
          </h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
            Billed to private legal name: <strong>{user.fullName}</strong> (never visible to other users)
          </span>
        </div>
        {(user.billingHistory || []).length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No transactions yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {user.billingHistory.map((inv) => (
              <div
                key={inv.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  fontSize: '0.88rem'
                }}
              >
                <div>
                  <strong>{inv.item}</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
                    {new Date(inv.date).toLocaleDateString()} • Receipt #{inv.id}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong>
                    {inv.tokensUsed > 0
                      ? `${inv.tokensUsed} Tokens`
                      : `$${Number(inv.amountCad).toFixed(2)} CAD`}
                  </strong>
                  <div style={{ fontSize: '0.74rem', color: 'var(--emerald)' }}>{inv.status}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
