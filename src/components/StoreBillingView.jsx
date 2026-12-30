import React, { useState } from 'react';
import { CreditCard, CheckCircle2, Crown, Sparkles, Receipt, Coins, Printer, X, Zap, Gift, Copy } from 'lucide-react';
import { apiRequest } from '../api.js';
import { attemptNativeStorePurchase, isNativeStoreBilling } from '../iap.js';
import { openHelcimCheckout } from '../helcim.js';

export default function StoreBillingView({ user, config, onUserUpdate, showToast }) {
  const [busyId, setBusyId] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [giftCodeInput, setGiftCodeInput] = useState('');
  const [createdGiftCode, setCreatedGiftCode] = useState('');
  const flags = config?.featureFlags || {};
  const ownedPacks = new Set(user.ownedEmojiPacks || []);
  const subActive = Boolean(user.subscription?.active);
  const tokenBalance = user.tokenBalance ?? 0;

  const plans = config?.membershipPlans || [
    { id: 'plan-1m', months: 1, name: '1-Month Pass', priceCad: 15, priceTokens: 150, badge: 'Flexible' },
    { id: 'plan-3m', months: 3, name: '3-Month Plan', priceCad: 40, priceTokens: 400, badge: 'Save $5 CAD' },
    { id: 'plan-6m', months: 6, name: '6-Month Plan', priceCad: 75, priceTokens: 750, badge: 'Most Popular • Save $15' },
    { id: 'plan-12m', months: 12, name: '12-Month Annual VIP', priceCad: 140, priceTokens: 1400, badge: 'Best Value • Save $40' }
  ];

  const isBoosted = Boolean(user.boostedUntil && new Date(user.boostedUntil).getTime() > Date.now());
  const referralUrl = `${window.location.origin}/?ref=${user.referralCode || ''}`;

  async function handleBoostProfile() {
    setBusyId('boost');
    try {
      const res = await apiRequest('/api/billing/boost', { method: 'POST' });
      onUserUpdate(res.user);
      showToast('⚡ Profile Boosted for 24 hours! You now appear at the top of Discover.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function copyReferralLink() {
    const shareText = `Join me on TalkDate (19+ Canadian video-first dating with 500-word stories)! Use code ${user.referralCode} for +50 Free Tokens: ${referralUrl}`;
    if (navigator.share) {
      navigator.share({ title: 'Join TalkDate (+50 Free Tokens)', text: shareText, url: referralUrl }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(referralUrl).catch(() => {});
      showToast(`Copied invite link! Share code ${user.referralCode} for +50 Free Tokens each.`);
    }
  }

  async function handleRedeemPromo(e) {
    e.preventDefault();
    if (!promoCodeInput.trim()) return;
    try {
      const res = await apiRequest('/api/billing/redeem-promo', {
        method: 'POST',
        body: JSON.stringify({ code: promoCodeInput })
      });
      onUserUpdate(res.user);
      setPromoCodeInput('');
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBuyGiftCard(type) {
    try {
      const res = await apiRequest('/api/billing/gift-cards/buy', {
        method: 'POST',
        body: JSON.stringify({ type, amount: 150 })
      });
      onUserUpdate(res.user);
      setCreatedGiftCode(res.giftCard.code);
      navigator.clipboard?.writeText(res.giftCard.code).catch(() => {});
      showToast(`🎁 Created Gift Card ${res.giftCard.code} (copied to clipboard)!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBuyFrame(frame) {
    try {
      const res = await apiRequest('/api/billing/buy-frame', {
        method: 'POST',
        body: JSON.stringify({ frameId: frame.id })
      });
      onUserUpdate(res.user);
      showToast(`✨ Equipped ${frame.name}! Your card now shines on Discover & Video Lobbies.`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBuyVideoBg(pack) {
    try {
      const res = await apiRequest('/api/billing/buy-video-bg', {
        method: 'POST',
        body: JSON.stringify({ bgId: pack.id })
      });
      onUserUpdate(res.user);
      showToast(`${pack.icon} Unlocked & equipped "${pack.name}" for your live video dates!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleRedeemGiftCard(e) {
    e.preventDefault();
    if (!giftCodeInput.trim()) return;
    try {
      const res = await apiRequest('/api/billing/gift-cards/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: giftCodeInput })
      });
      onUserUpdate(res.user);
      setGiftCodeInput('');
      showToast(`🎁 ${res.message}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBuyTokens(bundle) {
    setBusyId(bundle.id);
    try {
      const iap = await attemptNativeStorePurchase({ kind: 'tokens', itemId: bundle.id });
      if (iap.native) {
        onUserUpdate(iap.user);
        showToast(`Added +${bundle.tokens} Tokens via App Store / Google Play!`);
        return;
      }
      const hc = await openHelcimCheckout({ kind: 'tokens', itemId: bundle.id });
      if (hc.handled) {
        if (hc.cancelled) {
          showToast('Checkout cancelled.');
          return;
        }
        onUserUpdate(hc.user);
        showToast(`Payment approved via Helcim (CAD)! +${bundle.tokens} Tokens added.`);
        return;
      }
      const checkout = await apiRequest('/api/billing/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ kind: 'tokens', itemId: bundle.id })
      });
      if (checkout.mode === 'stripe' && checkout.url) {
        window.location.href = checkout.url;
        return;
      }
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

  async function handleSubscribe(plan, payWith = 'cad') {
    setBusyId(`${plan.id}-${payWith}`);
    try {
      if (payWith === 'cad') {
        const iap = await attemptNativeStorePurchase({ kind: 'membership', itemId: plan.id });
        if (iap.native) {
          onUserUpdate(iap.user);
          showToast(`${plan.name} activated via App Store / Google Play!`);
          return;
        }
        const hc = await openHelcimCheckout({ kind: 'membership', itemId: plan.id });
        if (hc.handled) {
          if (hc.cancelled) {
            showToast('Checkout cancelled.');
            return;
          }
          onUserUpdate(hc.user);
          showToast(`Payment approved via Helcim (CAD)! ${plan.name} is now active.`);
          return;
        }
        const checkout = await apiRequest('/api/billing/create-checkout-session', {
          method: 'POST',
          body: JSON.stringify({ kind: 'membership', itemId: plan.id })
        });
        if (checkout.mode === 'stripe' && checkout.url) {
          window.location.href = checkout.url;
          return;
        }
      }
      const res = await apiRequest('/api/billing/subscribe', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id, payWith })
      });
      onUserUpdate(res.user);
      showToast(
        payWith === 'tokens'
          ? `${plan.name} activated using ${plan.priceTokens} Tokens!`
          : `${plan.name} ($${plan.priceCad.toFixed(2)} CAD) activated! Receipt saved.`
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
      showToast('Membership auto-renew cancelled.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleAutoRenew() {
    const next = user.subscription?.autoRenew === false;
    setBusyId('autorenew');
    try {
      const res = await apiRequest('/api/billing/auto-renew', {
        method: 'POST',
        body: JSON.stringify({ enabled: next })
      });
      onUserUpdate(res.user);
      showToast(next ? 'Helcim recurring auto-renew enabled.' : 'Auto-renew paused (access continues through current period).');
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function computeReceiptTax(inv) {
    if (inv.taxInfo) return inv.taxInfo;
    const total = Number(inv.amountCad || 0);
    if (total <= 0) return null;
    const locParts = String(user.location || '').split(',');
    const prov = locParts.length > 1 ? locParts[1].trim().toUpperCase().slice(0, 2) : 'ON';
    const rates = {
      ON: { label: 'HST (13%)', rate: 0.13 },
      BC: { label: 'GST (5%)', rate: 0.05 },
      AB: { label: 'GST (5%)', rate: 0.05 },
      QC: { label: 'GST+QST (14.975%)', rate: 0.14975 },
      NS: { label: 'HST (14%)', rate: 0.14 },
      NB: { label: 'HST (15%)', rate: 0.15 },
      NL: { label: 'HST (15%)', rate: 0.15 },
      PE: { label: 'HST (15%)', rate: 0.15 }
    };
    const info = rates[prov] || { label: 'GST (5%)', rate: 0.05 };
    const subtotalCad = Number((total / (1 + info.rate)).toFixed(2));
    const taxCad = Number((total - subtotalCad).toFixed(2));
    return { province: prov, taxLabel: info.label, subtotalCad, taxCad, totalCad: total };
  }

  async function handleBuyPack(pack, payWith = 'cad') {
    setBusyId(`${pack.id}-${payWith}`);
    try {
      if (payWith === 'cad') {
        const iap = await attemptNativeStorePurchase({ kind: 'emoji', itemId: pack.id });
        if (iap.native) {
          onUserUpdate(iap.user);
          showToast(`Unlocked "${pack.name}" via App Store / Google Play!`);
          return;
        }
        const hc = await openHelcimCheckout({ kind: 'emoji', itemId: pack.id });
        if (hc.handled) {
          if (hc.cancelled) {
            showToast('Checkout cancelled.');
            return;
          }
          onUserUpdate(hc.user);
          showToast(`Payment approved via Helcim (CAD)! Unlocked "${pack.name}".`);
          return;
        }
        const checkout = await apiRequest('/api/billing/create-checkout-session', {
          method: 'POST',
          body: JSON.stringify({ kind: 'emoji', itemId: pack.id })
        });
        if (checkout.mode === 'stripe' && checkout.url) {
          window.location.href = checkout.url;
          return;
        }
      }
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span className={`badge ${isNativeStoreBilling() || config?.stripeEnabled ? 'badge-emerald' : 'badge-gold'}`}>
              {isNativeStoreBilling()
                ? '📱 Apple / Google In-App Billing Active'
                : config?.stripeEnabled
                ? '🔒 Stripe Live CAD Checkout Active'
                : '🧪 Demo Checkout (Set STRIPE_SECRET_KEY in Azure for Live Cards)'}
            </span>
          </div>
          <h2 style={{ fontSize: '1.9rem' }}>Membership Plans, Tokens &amp; Receipts</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Choose 1, 3, 6, or 12-month plans in CAD or TalkDate Tokens, unlock Paid Emojis, and print receipts anytime.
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

      {/* Growth & Boost Row: 24-Hour Profile Boost + Refer-a-Friend (+50 Tokens) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #fff1f2, #ffffff)',
            borderColor: '#fecdd3',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-rose">
              <Zap size={12} /> 24-HOUR PROFILE BOOST
            </span>
            <strong style={{ color: '#b45309' }}>25 🪙 Tokens</strong>
          </div>
          <h4 style={{ fontSize: '1.15rem' }}>Jump to the Top of Discover</h4>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Get up to 5× more profile views and likes by pinning your card at the very top of Discover for 24 hours.
          </p>
          {isBoosted ? (
            <span className="badge badge-emerald" style={{ width: 'fit-content' }}>
              ⚡ Boost Active until {new Date(user.boostedUntil).toLocaleString()}
            </span>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 'auto', width: 'fit-content' }}
              disabled={busyId === 'boost'}
              onClick={handleBoostProfile}
            >
              <Zap size={14} /> Boost My Profile (25 Tokens)
            </button>
          )}
        </div>

        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #fef3c7, #ffffff)',
            borderColor: '#fde68a',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-gold">
              <Gift size={12} /> INVITE FRIENDS BONUS
            </span>
            <strong style={{ color: '#059669' }}>+50 Free Tokens Each</strong>
          </div>
          <h4 style={{ fontSize: '1.15rem' }}>Share Code: {user.referralCode}</h4>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Invite single 19+ friends! Earn escalating rewards ({user.referralCount || 0} / 5 friends joined):
          </p>
          <div className="word-meter" style={{ height: 8 }}>
            <div
              className="word-meter-fill"
              style={{
                width: `${Math.min(100, ((user.referralCount || 0) / 5) * 100)}%`,
                background: 'linear-gradient(90deg, #f59e0b, #e11d48)'
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: (user.referralCount || 0) >= 1 ? 700 : 500, color: (user.referralCount || 0) >= 1 ? '#059669' : 'var(--text-muted)' }}>
              <span>1 Friend → +50 Free Tokens</span>
              <span>{(user.referralCount || 0) >= 1 ? '✓ Unlocked' : 'Locked'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: (user.referralCount || 0) >= 3 ? 700 : 500, color: (user.referralCount || 0) >= 3 ? '#059669' : 'var(--text-muted)' }}>
              <span>3 Friends → 1 Free Month ($15 CAD)</span>
              <span>{(user.referralCount || 0) >= 3 ? '✓ Unlocked' : `${user.referralCount || 0}/3`}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: (user.referralCount || 0) >= 5 ? 700 : 500, color: (user.referralCount || 0) >= 5 ? '#059669' : 'var(--text-muted)' }}>
              <span>5 Friends → Gold Aura Frame + Free Mixer Ticket</span>
              <span>{(user.referralCount || 0) >= 5 ? '✓ Unlocked' : `${user.referralCount || 0}/5`}</span>
            </div>
          </div>
          <button
            className="btn btn-gold btn-sm"
            style={{ marginTop: 'auto', width: 'fit-content' }}
            onClick={copyReferralLink}
          >
            <Copy size={14} /> Share / Copy Invite Link
          </button>
        </div>
      </div>

      {/* #23 Giftable Memberships & Token Gift Cards + #24 Creator Promo Codes */}
      {(flags.giftCards || flags.promoCodes) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
          {flags.promoCodes && (
            <form className="card" onSubmit={handleRedeemPromo} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="badge badge-purple" style={{ width: 'fit-content' }}>CREATOR / PROMO CODE</span>
              <h4 style={{ fontSize: '1.1rem' }}>Redeem a Promo Code</h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Have an influencer or launch code (try <strong>TALKDATE50</strong>)? Enter it below for instant Bonus Tokens.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  placeholder="Enter code (e.g. TALKDATE50)"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">Apply</button>
              </div>
            </form>
          )}

          {flags.giftCards && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="badge badge-gold" style={{ width: 'fit-content' }}>GIFT CARDS (MEMBERSHIP / TOKENS)</span>
              <h4 style={{ fontSize: '1.1rem' }}>Buy or Redeem a TalkDate Gift Card</h4>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-gold btn-sm" onClick={() => handleBuyGiftCard('membership-1m')}>
                  Buy 1-Mo Gift Pass (150 🪙)
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleBuyGiftCard('tokens')}>
                  Buy 150-Token Gift Card
                </button>
              </div>
              {createdGiftCode && (
                <div className="soft-panel" style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700 }}>
                  Your Gift Code: <code>{createdGiftCode}</code> (share with a friend!)
                </div>
              )}
              <form onSubmit={handleRedeemGiftCard} style={{ display: 'flex', gap: 8 }}>
                <input
                  placeholder="Redeem TALKDATE-XXXXXX"
                  value={giftCodeInput}
                  onChange={(e) => setGiftCodeInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">Redeem</button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* #44 Animated Profile Frames & #45 Custom Video Room Backgrounds */}
      {(flags.animatedProfileFrames || flags.videoRoomBackgrounds) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {flags.animatedProfileFrames && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ fontSize: '1.35rem' }}>Animated Profile Frames &amp; Gold Aura Borders</h3>
                <span className="badge badge-gold">Stand Out in Discover &amp; Video Lobbies</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                {(config?.profileFrames || []).map((f) => {
                  const owned = (user.ownedFrames || []).includes(f.id);
                  const equipped = user.equippedFrame === f.id;
                  return (
                    <div key={f.id} className={`soft-panel ${f.cssClass}`} style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#fff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.88rem' }}>{f.name}</strong>
                        <span className="badge badge-gold">{f.tokens} 🪙</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{f.description}</div>
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ marginTop: 'auto' }}
                        onClick={() => handleBuyFrame(f)}
                      >
                        {equipped ? '✓ Equipped' : owned ? 'Equip Frame' : `Unlock (${f.tokens} 🪙)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {flags.videoRoomBackgrounds && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ fontSize: '1.35rem' }}>Custom Video Room Backgrounds &amp; Lighting Filters</h3>
                <span className="badge badge-purple">40 Tokens / Pack</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                {(config?.videoBackgroundPacks || []).map((b) => {
                  const owned = (user.ownedVideoBgs || []).includes(b.id);
                  const equipped = user.equippedVideoBg === b.id;
                  return (
                    <div key={b.id} className="soft-panel" style={{ background: b.bg, color: '#fff', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.88rem' }}>{b.icon} {b.name}</strong>
                        <span className="badge badge-gold">{b.tokens} 🪙</span>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-secondary' : 'btn-gold'}`}
                        style={{ marginTop: 'auto' }}
                        onClick={() => handleBuyVideoBg(b)}
                      >
                        {equipped ? '✓ Equipped' : owned ? 'Equip Pack' : `Unlock (${b.tokens} 🪙)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1 / 3 / 6 / 12-Month Membership Plans */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CreditCard size={22} color="#e11d48" />
            <h3 style={{ fontSize: '1.5rem' }}>All-Access Membership (1 / 3 / 6 / 12 Months)</h3>
          </div>
          {subActive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="badge badge-emerald">
                Active: {user.subscription?.plan}
                {user.subscription?.renewDate
                  ? ` • Until ${new Date(user.subscription.renewDate).toLocaleDateString()}`
                  : ''}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={handleToggleAutoRenew} disabled={busyId === 'autorenew'}>
                {user.subscription?.autoRenew === false ? 'Enable Auto-Renew' : 'Auto-Renew ON (Helcim)'}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleCancel} disabled={busyId === 'cancel'}>
                Cancel Plan
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: 16 }}>
          {plans.map((plan) => {
            const isVip = plan.tier === 'platinum' || plan.tier === 'concierge';
            return (
            <div
              key={plan.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                background:
                  plan.tier === 'concierge'
                    ? 'linear-gradient(135deg, #1f1626, #3b1c4a)'
                    : plan.tier === 'platinum'
                    ? 'linear-gradient(135deg, #fffbeb, #ffffff)'
                    : plan.months === 6
                    ? 'linear-gradient(135deg, #fff1f2, #ffffff)'
                    : '#ffffff',
                color: plan.tier === 'concierge' ? '#ffffff' : undefined,
                borderColor: isVip ? '#d97706' : plan.months === 6 ? '#fda4af' : 'var(--border)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className={`badge ${plan.months >= 6 || isVip ? 'badge-rose' : 'badge-gold'}`}>{plan.badge}</span>
                <span style={{ fontSize: '0.78rem', color: plan.tier === 'concierge' ? '#e2e8f0' : 'var(--text-soft)', fontWeight: 700 }}>
                  ${(plan.priceCad / plan.months).toFixed(2)}/mo
                </span>
              </div>
              <h4 style={{ fontSize: '1.2rem' }}>{plan.name}</h4>
              {plan.savings && (
                <div style={{ fontSize: '0.76rem', color: plan.tier === 'concierge' ? '#fde68a' : 'var(--text-muted)' }}>
                  {plan.savings}
                </div>
              )}
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: plan.tier === 'concierge' ? '#fbbf24' : '#be123c' }}>
                ${plan.priceCad.toFixed(2)} <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>CAD</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: plan.tier === 'concierge' ? '#fde68a' : '#b45309', fontWeight: 700 }}>
                or {plan.priceTokens} Tokens
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                <button
                  className="btn btn-gold btn-sm"
                  style={{ flex: 1 }}
                  disabled={busyId === `${plan.id}-tokens`}
                  onClick={() => handleSubscribe(plan, 'tokens')}
                >
                  {plan.priceTokens} Tokens
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={busyId === `${plan.id}-cad`}
                  onClick={() => handleSubscribe(plan, 'cad')}
                >
                  ${plan.priceCad} CAD
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Buy Tokens Section */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Coins size={22} color="#d97706" />
          <h3 style={{ fontSize: '1.5rem' }}>Buy TalkDate Tokens (CAD)</h3>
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
                      <CheckCircle2 size={15} /> Owned &amp; Ready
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
                        ${pack.priceCad.toFixed(2)} CAD
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Billing & Printable Receipts */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Receipt size={18} color="#e11d48" /> Private Billing &amp; Official Receipts
          </h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
            Billed to private legal name: <strong>{user.fullName}</strong> (never shown publicly)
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
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  fontSize: '0.88rem',
                  gap: 12,
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <strong>{inv.item}</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
                    {new Date(inv.date).toLocaleString()} • Receipt #{inv.id} • {inv.paymentMethod || 'Card (CAD)'}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ textAlign: 'right' }}>
                    <strong>
                      {inv.tokensUsed > 0
                        ? `${inv.tokensUsed} Tokens`
                        : `$${Number(inv.amountCad).toFixed(2)} CAD`}
                    </strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--emerald)' }}>{inv.status}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedReceipt(inv)}
                  >
                    <Printer size={13} /> Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Printable Official Receipt Modal */}
      {selectedReceipt && (
        <div className="modal-backdrop" onClick={() => setSelectedReceipt(null)}>
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.4rem' }}>TalkDate Official Receipt</h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>Receipt #{selectedReceipt.id}</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedReceipt(null)}>
                <X size={15} />
              </button>
            </div>

            <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Billed To (Private):</span>
                <strong>{user.fullName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Account Screen Name:</span>
                <strong>@{user.screenName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Date:</span>
                <strong>{new Date(selectedReceipt.date).toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Item:</span>
                <strong>{selectedReceipt.item}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Merchant:</span>
                <strong>Sarg Tech Group (TalkDate Canada)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Payment Method:</span>
                <strong>{selectedReceipt.paymentMethod || 'Helcim (CAD)'}</strong>
              </div>
              {selectedReceipt.helcimTransactionId && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Helcim Transaction ID:</span>
                  <strong>{selectedReceipt.helcimTransactionId}</strong>
                </div>
              )}
              {(!selectedReceipt.tokensUsed || selectedReceipt.tokensUsed <= 0) && (() => {
                const tx = computeReceiptTax(selectedReceipt);
                if (!tx) return null;
                return (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Subtotal (CAD):</span>
                      <span>${tx.subtotalCad.toFixed(2)} CAD</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{tx.province} {tx.taxLabel}:</span>
                      <span>${tx.taxCad.toFixed(2)} CAD</span>
                    </div>
                  </>
                );
              })()}
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem' }}>
                <strong>Total Paid:</strong>
                <strong style={{ color: '#059669' }}>
                  {selectedReceipt.tokensUsed > 0
                    ? `${selectedReceipt.tokensUsed} Tokens`
                    : `$${Number(selectedReceipt.amountCad).toFixed(2)} CAD`}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSelectedReceipt(null)}>
                Close
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => window.print()}>
                <Printer size={15} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
