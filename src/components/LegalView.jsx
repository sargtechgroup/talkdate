import React, { useState } from 'react';
import { Scale, CreditCard, Lock, ShieldCheck, Smartphone, Download, CheckCircle2 } from 'lucide-react';

export default function LegalView({ initialTab = 'tos', deferredPrompt, onInstallPwa, showToast }) {
  const [tab, setTab] = useState(initialTab); // tos | payment | privacy | guidelines | download

  const tabs = [
    { id: 'download', label: 'Download App (Android & iOS)', icon: Smartphone },
    { id: 'tos', label: 'Terms of Service (18+)', icon: Scale },
    { id: 'payment', label: 'Payment & Token Terms', icon: CreditCard },
    { id: 'privacy', label: 'Privacy Policy', icon: Lock },
    { id: 'guidelines', label: 'Safety & Community Rules', icon: ShieldCheck }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <span className="badge badge-rose" style={{ marginBottom: 6 }}>18+ ADULTS ONLY • OFFICIAL POLICIES &amp; APPS</span>
        <h2 style={{ fontSize: '1.85rem' }}>Legal Terms, Safety Policies &amp; App Downloads</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Public URLs ready for Apple App Store, Google Play Store &amp; payment verification: <code>/terms</code>, <code>/privacy</code>, <code>/payment-terms</code>, <code>/community-guidelines</code>.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* DOWNLOAD APP HUB */}
      {tab === 'download' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-emerald" style={{ width: 'fit-content' }}>INSTANT INSTALL • WORKS NOW</span>
            <h3 style={{ fontSize: '1.35rem' }}>Install TalkDate App (Phone &amp; PC)</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Install TalkDate directly to your home screen with full-screen mode, live video dating, and push notifications—no store wait required.
            </p>
            <button
              className="btn btn-primary"
              style={{ marginTop: 'auto' }}
              onClick={() => {
                if (onInstallPwa && deferredPrompt) {
                  onInstallPwa();
                } else {
                  showToast('On iPhone Safari: tap Share → "Add to Home Screen". On Android Chrome: tap Menu (⋮) → "Install App".');
                }
              }}
            >
              <Download size={16} /> Install TalkDate Now
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-gold" style={{ width: 'fit-content' }}>ANDROID • GOOGLE PLAY</span>
            <h3 style={{ fontSize: '1.35rem' }}>TalkDate for Android</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Package ID: <code>com.sargtechgroup.talkdate</code>. Includes native Camera, Microphone, and Push Notification support for Video Dating Events.
            </p>
            <div className="soft-panel" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Built via Capacitor Android (`android/`). Download signed `.apk` / `.aab` releases from your GitHub Actions Mobile Builds or Google Play Console once published.
            </div>
            <a
              href="https://github.com/sargtechgroup/talkdate/actions/workflows/mobile_builds.yml"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ marginTop: 'auto', textDecoration: 'none' }}
            >
              <Smartphone size={15} /> Get Android Build (APK / AAB)
            </a>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="badge badge-purple" style={{ width: 'fit-content' }}>iOS • APPLE APP STORE</span>
            <h3 style={{ fontSize: '1.35rem' }}>TalkDate for iPhone &amp; iPad</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Bundle ID: <code>com.sargtechgroup.talkdate</code>. Configured with iOS Camera, Microphone, and Photo Library permissions for App Store review.
            </p>
            <div className="soft-panel" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              On iPhone right now: open this site in Safari, tap the <strong>Share</strong> icon, and tap <strong>Add to Home Screen</strong> for the full native experience.
            </div>
            <a
              href="https://github.com/sargtechgroup/talkdate/actions/workflows/mobile_builds.yml"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ marginTop: 'auto', textDecoration: 'none' }}
            >
              <Smartphone size={15} /> Get iOS Xcode Build
            </a>
          </div>
        </div>
      )}

      {/* TERMS OF SERVICE (18+) */}
      {tab === 'tos' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7, fontSize: '0.92rem' }}>
          <h3>Terms of Service — TalkDate (Strict 18+ Platform)</h3>
          <p style={{ color: 'var(--text-soft)', fontSize: '0.82rem' }}>Last Updated: December 2026 • Governing Law: Canada</p>
          <p>
            <strong>1. Strict 18+ Eligibility:</strong> TalkDate is exclusively for adults aged <strong>18 years or older</strong>. By creating an account, you represent and warrant that you are at least 18 years old and legally able to enter into this agreement. Any account suspected of belonging to a minor is immediately terminated and reported where required by law.
          </p>
          <p>
            <strong>2. Account Identity &amp; Screen Name Privacy:</strong> Members must provide accurate registration information, including a private Legal Full Name (used solely for site administration, safety verification, and credit card billing) and a public Screen Name (<code>@ScreenName</code>). Your Legal Full Name is never displayed to other members.
          </p>
          <p>
            <strong>3. 500-Word Authentic Profile Standard:</strong> Members agree to write truthful, original profile descriptions (minimum 500 words) and upload only authentic photos of themselves. Impersonation, catfishing, or commercial solicitation is strictly prohibited.
          </p>
          <p>
            <strong>4. Video Dating Events &amp; 7-Day Safety Archive:</strong> By entering any live Video Dating Event or accepting a direct Video Date Request, you consent to automated AI Safety Monitoring and temporary <strong>7-day safety archiving</strong> of session metadata, in-call chat transcripts, and periodic safety frames strictly for abuse investigation. Archives are automatically purged after 7 days.
          </p>
          <p>
            <strong>5. Suspension, IP Bans &amp; Disputes:</strong> TalkDate reserves the right to suspend accounts, close event rooms, or ban IP addresses for violations of these Terms or our Community Guidelines. Suspended users retain the right to submit a formal <strong>Dispute / Appeal</strong> through the platform for Site Admin review.
          </p>
          <p>
            <strong>6. Limitation of Liability:</strong> TalkDate provides an online venue for adults to connect and does not conduct criminal background checks on every member. You are solely responsible for your interactions on and off the platform. Always meet in public places and follow personal safety precautions.
          </p>
        </div>
      )}

      {/* PAYMENT & TOKEN TERMS */}
      {tab === 'payment' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7, fontSize: '0.92rem' }}>
          <h3>Payment, Subscription &amp; Token Terms (CAD)</h3>
          <p style={{ color: 'var(--text-soft)', fontSize: '0.82rem' }}>All prices listed in Canadian Dollars (CAD)</p>
          <p>
            <strong>1. Membership Plans (1 / 3 / 6 / 12 Months):</strong> All-Access memberships are available in 1-month ($15.00 CAD / 150 Tokens), 3-month ($40.00 CAD / 400 Tokens), 6-month ($75.00 CAD / 750 Tokens), and 12-month ($140.00 CAD / 1,400 Tokens) increments. Plans renew automatically at the end of the selected term unless cancelled prior to the renewal date in your Billing settings.
          </p>
          <p>
            <strong>2. TalkDate Tokens &amp; Paid Emoji Packs:</strong> Tokens and Paid Emoji Packs are digital, non-transferable virtual items with no cash value outside TalkDate. Once purchased or redeemed, digital goods are delivered immediately and are non-refundable except where required by Canadian consumer protection law.
          </p>
          <p>
            <strong>3. Official Receipts &amp; Private Billing:</strong> Every CAD and Token transaction generates a numbered Official Receipt accessible and printable anytime under <strong>Plans, Tokens &amp; Receipts</strong>. Credit card billing details are tied strictly to your private Legal Full Name and never exposed publicly.
          </p>
          <p>
            <strong>4. Mobile Store Billing (Apple &amp; Google):</strong> Subscriptions and digital items purchased inside the iOS App Store or Google Play Store apps are billed and managed through your Apple ID or Google Play account in accordance with their respective store terms.
          </p>
          <p>
            <strong>5. Chargebacks &amp; Billing Disputes:</strong> If you believe a charge was made in error, please submit a billing issue via <strong>Report Issue / Dispute</strong> before initiating a bank chargeback so our team can resolve it promptly.
          </p>
        </div>
      )}

      {/* PRIVACY POLICY */}
      {tab === 'privacy' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7, fontSize: '0.92rem' }}>
          <h3>Privacy Policy (Canadian PIPEDA Aligned)</h3>
          <p>
            <strong>1. Information We Collect:</strong> We collect your private Legal Full Name, email address, age (18+ verification), city/province, sex, gender, hobbies, compatibility matrix answers, profile photos, messages, IP address (for security &amp; abuse prevention), and billing records.
          </p>
          <p>
            <strong>2. Strict Public Redaction:</strong> Other members can ONLY view your public <code>@ScreenName</code>, age, city/province, sex, gender, photos, hobbies, compatibility score, and 500-word bio. Your Legal Full Name, email, IP address, and billing receipts are strictly hidden from all non-admin users.
          </p>
          <p>
            <strong>3. 7-Day Video Safety Retention:</strong> Video Dating Event safety snapshots and in-call transcripts are retained for a maximum of <strong>7 days</strong> exclusively for safety and complaint investigation, after which they are automatically deleted.
          </p>
          <p>
            <strong>4. No Sale of Personal Data:</strong> TalkDate does not sell your personal information, private messages, or photos to third-party data brokers or advertisers.
          </p>
          <p>
            <strong>5. Your Rights:</strong> You may update your profile, cancel subscriptions, request a copy of your receipts, or request account deletion by contacting Site Administration through the Support &amp; Safety tab.
          </p>
        </div>
      )}

      {/* COMMUNITY GUIDELINES */}
      {tab === 'guidelines' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7, fontSize: '0.92rem' }}>
          <h3>Community Guidelines, Anti-Racism &amp; AI Safety Policy</h3>
          <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <li><strong>Zero Tolerance for Racism &amp; Hate Speech:</strong> Racial slurs, hate speech, discrimination, or derogatory attacks based on race, ethnicity, religion, gender identity, or sexual orientation result in immediate flagging, account suspension, and IP ban.</li>
            <li><strong>Respectful Video Dating Conduct:</strong> Keep attire and behavior appropriate during all Video Dating Events. Nudity, explicit sexual acts, threats, or harassment are blocked by our AI Safety Monitor and result in instant removal.</li>
            <li><strong>No Scams, Crypto Pitches, or External Solicitation:</strong> Promoting OnlyFans, CashApp/Venmo requests, crypto schemes, or escort services is strictly forbidden.</li>
            <li><strong>Protect Privacy (No Doxxing):</strong> Never post another person&apos;s phone number, home address, workplace, or real full name publicly.</li>
            <li><strong>Report &amp; Dispute Fairly:</strong> Use the <strong>Flag to AI</strong> button during video calls or submit proof under <strong>Report Issue / Dispute</strong>. You can track live complaint status anytime.</li>
          </ul>
          <div className="soft-panel" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#047857', fontWeight: 600 }}>
            <CheckCircle2 size={18} /> Protected 24/7 by TalkDate Automated AI Safety Moderation &amp; Human Site Admins.
          </div>
        </div>
      )}
    </div>
  );
}
