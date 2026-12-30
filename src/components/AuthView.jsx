import React, { useState } from 'react';
import {
  Heart,
  Sparkles,
  Video,
  ShieldCheck,
  Upload,
  CheckCircle2,
  CreditCard,
  Wand2,
  Trash2,
  Sliders
} from 'lucide-react';
import { apiRequest, uploadPhotos, countWords } from '../api.js';

const STARTER_BIO_DRAFT = `Hi! I am joining DateFinder because I genuinely believe meaningful love and lasting dates start with real substance, honest stories, and meeting face-to-face rather than endless shallow swiping. Living in Canada has taught me to appreciate every season—from crisp autumn hikes and cozy winter nights with good conversation to vibrant summer festivals, weekend road trips, and discovering hidden neighborhood coffee shops. Over the past few years I have focused on building a life that feels grounded, creative, and full of curiosity, and now I am genuinely excited to share that energy with someone special.

In my day-to-day life, I love balancing purposeful work with hobbies that keep me energized and present. Depending on the week, you might find me cooking a new recipe from scratch while playing my favorite playlist, exploring local art galleries and live music venues, staying active outdoors, or diving into a great book or documentary. Friends would describe me as warm, dependable, emotionally aware, and always ready for a good laugh—especially when plans take an unexpected turn. I value consistency, kindness to everyone around us, and the kind of communication where both people feel truly heard and celebrated.

When it comes to dating and relationships, I am looking for a genuine connection built on mutual respect, shared values, and real chemistry. I love someone who has passions of their own and lights up when talking about the things they care about, whether that is travel, food, music, fitness, design, or volunteering in the community. For me, quality time and playful banter go hand in hand: I want a partner who is equally happy dressing up for an unforgettable dinner date, laughing through a live Video Dating Event, or spending a relaxed Sunday morning making breakfast together without rushing anywhere.

What drew me to DateFinder specifically is the combination of thoughtful 500-word profiles, the Compatibility Matrix that matches us on hobbies and lifestyle, and the ability to meet face-to-face on live video before we ever plan our first in-person coffee or drink. Looking ahead over the next few years, I hope to travel more, keep learning new skills, build a warm home full of laughter and good food, and grow alongside a partner who feels like both my best friend and my favorite adventure. I believe great relationships are built through everyday kindness—remembering the little details, celebrating each other’s wins, supporting each other on tough days, and never losing our sense of playfulness and curiosity together.

If our match potential score sparks your curiosity, send me a message, drop a favorite emoji, or say hello in a Video Dating Event tonight—I promise I actually read every word of your story too and cannot wait to hear what makes you smile, what kind of life you are building, and what your ideal first date looks like. Tell me the last trip, meal, book, or live show that genuinely moved you, share one hobby you could talk about for hours, and let us see where a real, honest face-to-face conversation takes us!`;

export default function AuthView({ config, onAuthSuccess, showToast }) {
  const [mode, setMode] = useState('signup'); // 'login' | 'signup'
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // #18 AI 500-Word Bio Coach state
  const [showBioCoach, setShowBioCoach] = useState(false);
  const [coachPassion, setCoachPassion] = useState('');
  const [coachWeekend, setCoachWeekend] = useState('');
  const [coachValues, setCoachValues] = useState('');
  // Pre-Signup 60-Second Dating Archetype Quiz state
  const [quizOpen, setQuizOpen] = useState(true);
  const [quizCity, setQuizCity] = useState('Toronto, ON');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  const QUIZ_QUESTIONS = [
    { key: 'socialEnergy', q: '1. Ideal Friday Night?', a: { label: 'Cozy wine & deep talk', val: 3 }, b: { label: 'Live music & friends', val: 9 } },
    { key: 'spontaneity', q: '2. Weekend Trip Style?', a: { label: 'Planned itinerary', val: 3 }, b: { label: 'Last-minute flight', val: 9 } },
    { key: 'ambition', q: '3. Career & Drive?', a: { label: 'Work-life balance', val: 4 }, b: { label: 'Building big goals', val: 9 } },
    { key: 'outdoorsiness', q: '4. City vs. Nature?', a: { label: 'Cafes & galleries', val: 3 }, b: { label: 'Trails & mountains', val: 9 } },
    { key: 'romance', q: '5. Romantic Style?', a: { label: 'Thoughtful daily acts', val: 5 }, b: { label: 'Grand surprises', val: 9 } }
  ];

  async function computeArchetypeQuiz(nextAnswers, city = quizCity) {
    const answeredCount = Object.keys(nextAnswers).length;
    if (answeredCount < 5) return;
    let archetype = 'The Cozy Deep-Talker';
    let bestMatch = 'Warm Connectors & Creative Souls';
    if (nextAnswers.spontaneity >= 7 && nextAnswers.romance >= 7) {
      archetype = 'The Spontaneous Romantic';
      bestMatch = 'Grounded Adventurers';
    } else if (nextAnswers.outdoorsiness >= 7) {
      archetype = 'The Grounded Adventurer';
      bestMatch = 'Spontaneous Romantics';
    } else if (nextAnswers.ambition >= 7 && nextAnswers.socialEnergy >= 7) {
      archetype = 'The Ambitious Connector';
      bestMatch = 'Thoughtful Visionaries';
    }
    let matchCount = 12;
    try {
      const res = await apiRequest('/api/public/archetype-preview', {
        method: 'POST',
        body: JSON.stringify({ city, matrix: nextAnswers })
      });
      matchCount = res.matchCount || 12;
    } catch {
      // keep default 12
    }
    setQuizResult({ archetype, bestMatch, matchCount, city, matrix: nextAnswers });
  }

  function applyQuizToSignup() {
    if (!quizResult) return;
    setForm((prev) => ({
      ...prev,
      location: quizResult.city,
      matrix: { ...prev.matrix, ...quizResult.matrix }
    }));
    setMode('signup');
    setStep(1);
    showToast(`Matrix pre-filled for "${quizResult.archetype}"! Complete signup to unlock your matches.`);
  }

  function shareArchetypeCard() {
    if (!quizResult) return;
    const text = `I got "${quizResult.archetype}" on TalkDate! Best match: ${quizResult.bestMatch}. Take the 60s quiz + get +50 Free Tokens with code TALKDATE50: ${window.location.origin}`;
    if (navigator.share) {
      navigator.share({ title: 'My TalkDate Dating Archetype', text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast('Copied your shareable Dating Archetype card text!');
    }
  }
  // Option 2: 3-Prompt Guided Story Cards (syncs live into form.bio)
  const [storyPart1, setStoryPart1] = useState('');
  const [storyPart2, setStoryPart2] = useState('');
  const [storyPart3, setStoryPart3] = useState('');

  function syncGuidedBio(p1, p2, p3) {
    setStoryPart1(p1);
    setStoryPart2(p2);
    setStoryPart3(p3);
    const combined = [p1, p2, p3].map((s) => s.trim()).filter(Boolean).join('\n\n');
    setForm((prev) => ({ ...prev, bio: combined }));
  }

  function applyBioToGuidedCards(fullText) {
    const parts = String(fullText || '').split(/\n\s*\n/).filter(Boolean);
    if (parts.length >= 3) {
      const third = Math.ceil(parts.length / 3);
      setStoryPart1(parts.slice(0, third).join('\n\n'));
      setStoryPart2(parts.slice(third, third * 2).join('\n\n'));
      setStoryPart3(parts.slice(third * 2).join('\n\n'));
    } else {
      setStoryPart1(fullText || '');
      setStoryPart2('');
      setStoryPart3('');
    }
    setForm((prev) => ({ ...prev, bio: fullText }));
  }

  async function handlePreviewSignup() {
    setError('');
    if (!form.screenName?.trim() || !form.fullName?.trim() || !form.email?.trim() || !form.password) {
      setError('Complete Step 1 (Screen Name, Legal Name, Email & Password) first to preview Discover.');
      setStep(1);
      return;
    }
    if (!form.acceptedTerms) {
      setForm((prev) => ({ ...prev, acceptedTerms: true }));
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...form, acceptedTerms: true, previewMode: true })
      });
      showToast('Welcome to TalkDate Preview! Finish your 500-word story in Profile anytime to unlock Likes.');
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function buildCoachedBio() {
    const p = coachPassion.trim() || 'exploring creative projects, good food, and meaningful conversations';
    const w = coachWeekend.trim() || 'slow coffee mornings, exploring local trails, and cooking dinner with friends';
    const v = coachValues.trim() || 'honesty, kindness, curiosity, and showing up for the people I care about';
    const name = form.screenName.trim() ? `@${form.screenName.trim()}` : 'here';
    const loc = form.location.trim() || 'Canada';
    const draft = `Hi there — I'm ${name}, based in ${loc}, and I joined TalkDate because I genuinely believe real relationships start with depth, honesty, and actually getting to know the person behind the photos. Swipe apps never felt right to me because you cannot sum up a whole human being in three words. So here is the real, unfiltered story of who I am, what lights me up, and what I am hoping to build with the right partner.\n\nFirst, what I am most passionate about right now is ${p}. Whether I am diving into that after a busy week or sharing it with someone who is curious about the world, it keeps me energized, grounded, and constantly learning. I love people who have something they geek out about too — whether it is completely different from my own interests or something we can experience side by side. Curiosity is one of the most attractive qualities a person can have, and I love asking questions, hearing stories, and discovering new perspectives.\n\nIf you want to picture what a great weekend looks like with me, think ${w}. I enjoy a healthy balance between spontaneous adventures and cozy, unhurried time where we can just talk for hours without checking our phones. I appreciate the small moments just as much as the big trips: trying a new neighborhood coffee shop, laughing over a recipe that did not quite go as planned, or turning an ordinary Tuesday evening into something memorable simply because we are in good company.\n\nWhen it comes to relationships and the kind of life I want to build, my core values center around ${v}. Communication matters deeply to me — being able to talk openly about how we feel, navigate challenges as a team, and celebrate each other's wins without ego. I am looking for a genuine 19+ connection with someone emotionally mature, warm, and ready for something real rather than endless small talk that goes nowhere.\n\nThat is also why I love TalkDate's live video dating events and compatibility matrix: you can feel real chemistry face-to-face right away instead of texting for three weeks only to realize the vibe isn't there. I am excited to meet someone who values laughter, loyalty, mutual respect, and building shared memories across seasons of life.\n\nIf anything in my story resonated with you, send me a message, share a fun question, or invite me to a video date! Tell me what has been making you smile lately, what your favorite way to spend a Sunday is, or the one thing you could talk about for an hour straight. I promise to read your full story with the same care and show up as my authentic self from day one. Looking forward to meeting you soon and seeing where a real conversation can take us!`;
    applyBioToGuidedCards(draft);
    setShowBioCoach(false);
    showToast('Bio Coach drafted your personalized 500+ word story! Feel free to customize it.');
  }
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeEmail, setDisputeEmail] = useState('');
  const [disputeScreen, setDisputeScreen] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  // Forgot / Reset Password Modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetStep, setResetStep] = useState(1);

  async function handleSendResetCode(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail })
      });
      showToast(res.message);
      if (res.previewCode) setResetCode(res.previewCode);
      setResetStep(2);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleConfirmReset(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail, code: resetCode, newPassword: resetNewPass })
      });
      showToast(res.message);
      setShowResetModal(false);
      setResetStep(1);
      setResetCode('');
      setResetNewPass('');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handlePublicDispute(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/disputes', {
        method: 'POST',
        body: JSON.stringify({
          email: disputeEmail,
          screenName: disputeScreen,
          reason: disputeReason
        })
      });
      setShowDisputeModal(false);
      setDisputeReason('');
      showToast('Your Dispute / Appeal has been sent to Site Administration.');
    } catch (err) {
      showToast(err.message);
    }
  }

  // Login state
  const [loginEmail, setLoginEmail] = useState('maya@datefinder.ca');
  const [loginPassword, setLoginPassword] = useState('demo1234');
  const [loginAcceptedTerms, setLoginAcceptedTerms] = useState(false);

  // Signup state
  const [form, setForm] = useState({
    screenName: '',
    fullName: '',
    email: '',
    referralCode: new URLSearchParams(window.location.search).get('ref') || '',
    acceptedTerms: false,
    password: '',
    age: 28,
    location: 'Toronto, ON',
    sex: 'Female',
    gender: 'Woman',
    interestedInGenders: ['Man', 'Woman', 'Non-binary'],
    agePrefMin: 23,
    agePrefMax: 38,
    bio: '',
    photos: [],
    hobbies: ['Coffee Culture', 'Travel & Road Trips', 'Cooking & Gastronomy'],
    lifestyle: {
      relationshipGoal: 'Long-Term Relationship',
      loveLanguage: 'Quality Time',
      communicationStyle: 'Deep Late-Night Talks',
      pets: 'Dog Lover',
      smoking: 'Non-Smoker',
      drinking: 'Socially',
      kids: 'Open to Either',
      activityLevel: 'Moderately Active'
    },
    matrix: {
      socialEnergy: 6,
      spontaneity: 7,
      ambition: 7,
      outdoorsiness: 7,
      romance: 8
    },
    subscribeNow: false
  });

  const minWords = config?.minBioWords || 500;
  const currentWords = countWords(form.bio);
  const wordPct = Math.min(100, Math.round((currentWords / minWords) * 100));

  async function handleLogin(e, overrideEmail, overridePassword) {
    if (e) e.preventDefault();
    setError('');
    // Require explicit 19+ & TOS checkbox on standard form login
    if (e && !loginAcceptedTerms) {
      setError('You must confirm you are 19+ and agree to the Terms of Service, Payment Terms & Privacy Policy before signing in.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: overrideEmail ?? loginEmail,
          password: overridePassword ?? loginPassword
        })
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setLoading(true);
    try {
      const urls = await uploadPhotos(files);
      setForm((prev) => ({ ...prev, photos: [...prev.photos, ...urls].slice(0, 6) }));
      showToast(`Uploaded ${urls.length} photo(s)!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleHobby(hobby) {
    setForm((prev) => {
      const exists = prev.hobbies.includes(hobby);
      return {
        ...prev,
        hobbies: exists ? prev.hobbies.filter((h) => h !== hobby) : [...prev.hobbies, hobby]
      };
    });
  }

  function toggleGenderPref(g) {
    setForm((prev) => {
      const exists = prev.interestedInGenders.includes(g);
      return {
        ...prev,
        interestedInGenders: exists
          ? prev.interestedInGenders.filter((x) => x !== g)
          : [...prev.interestedInGenders, g]
      };
    });
  }

  async function handleSignup(e) {
    e.preventDefault();
    setError('');
    if (!form.acceptedTerms) {
      setError('You must confirm you are 19+ and accept the Terms of Service, Payment Terms, and Privacy Policy.');
      return;
    }
    if (currentWords < minWords) {
      setError(`Please write at least ${minWords} words in your bio (currently ${currentWords}).`);
      setStep(2);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      showToast('Welcome to DateFinder! Your profile is live.');
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      {/* Left Hero */}
      <div className="auth-hero">
        <div className="brand">
          <div className="brand-icon">
            <Heart size={20} fill="#fff" color="#fff" />
          </div>
          <span className="serif" style={{ fontSize: '1.5rem' }}>
            DateFinder
          </span>
          <span className="badge badge-gold">$15 CAD / mo</span>
        </div>

        <h1>
          Real 19+ love built on <span className="gradient-text">500-word stories, verified trust</span> &amp; live video.
        </h1>

        <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
          What swipe apps don&apos;t have: <strong>Zero 3-word fake bios</strong>, privacy-first <strong>@ScreenNames</strong>,{' '}
          <strong>✓ Verified Real selfies</strong>, AI-monitored video rooms, and <strong>1 Free Preview Video Speed-Date</strong> before you pay.
        </p>

        {/* Pre-Signup 60-Second Viral Dating Archetype Quiz */}
        <div
          className="card"
          style={{
            padding: 18,
            background: 'linear-gradient(135deg, #fff1f2, #ffffff 55%, #fffbeb)',
            borderColor: '#fecdd3'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: quizOpen ? 12 : 0 }}>
            <div>
              <span className="badge badge-rose" style={{ marginBottom: 4 }}>60-SECOND QUIZ • NO LOGIN</span>
              <h3 style={{ fontSize: '1.15rem', margin: 0 }}>What&apos;s Your Canadian Dating Archetype?</h3>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuizOpen((v) => !v)}>
              {quizOpen ? 'Hide' : 'Take Quiz'}
            </button>
          </div>

          {quizOpen && !quizResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>Your City:</label>
                <select
                  style={{ width: 'auto', fontSize: '0.82rem', padding: '5px 10px' }}
                  value={quizCity}
                  onChange={(e) => setQuizCity(e.target.value)}
                >
                  {(config?.cities || ['Toronto, ON', 'Vancouver, BC', 'Montreal, QC', 'Calgary, AB', 'Ottawa, ON']).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              {QUIZ_QUESTIONS.map((item) => (
                <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.82rem' }}>
                  <strong>{item.q}</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[item.a, item.b].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={`chip ${quizAnswers[item.key] === opt.val ? 'selected' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => {
                          const next = { ...quizAnswers, [item.key]: opt.val };
                          setQuizAnswers(next);
                          computeArchetypeQuiz(next, quizCity);
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>
                {Object.keys(quizAnswers).length} / 5 answered — tap all 5 to reveal your archetype &amp; local matches!
              </div>
            </div>
          )}

          {quizOpen && quizResult && (
            <div className="soft-panel" style={{ background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="badge badge-gold" style={{ width: 'fit-content' }}>YOUR ARCHETYPE</span>
              <h4 style={{ fontSize: '1.25rem', color: '#be123c', margin: 0 }}>{quizResult.archetype}</h4>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Top Match: <strong>{quizResult.bestMatch}</strong>
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#059669' }}>
                We found {quizResult.matchCount} singles near {quizResult.city} with high Matrix Match — unlock them free + claim +50 Tokens!
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={applyQuizToSignup}>
                  Apply to Signup &amp; Unlock Matches
                </button>
                <button type="button" className="btn btn-gold btn-sm" onClick={shareArchetypeCard}>
                  Share Archetype Card
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setQuizResult(null); setQuizAnswers({}); }}>
                  Retake
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="feature-grid">
          <div className="feature-item">
            <h4>
              <ShieldCheck size={16} color="#059669" /> Trust-First Safety
            </h4>
            <p>500-word bios, ✓ Verified Real selfies, private Legal Names &amp; zero tolerance for racism or abuse.</p>
          </div>
          <div className="feature-item">
            <h4>
              <Video size={16} color="#0284c7" /> Themed Video Events
            </h4>
            <p>Dog Lovers, Foodies &amp; Travel, 30+ Serious &amp; Sci-Fi live rooms — try your 1st date free!</p>
          </div>
          <div className="feature-item">
            <h4>
              Match Potential Matrix
            </h4>
            <p>Browse free &amp; see weighted compatibility across hobbies, lifestyle &amp; personality sliders.</p>
          </div>
          <div className="feature-item">
            <h4>
              <CreditCard size={16} color="#d97706" /> $15 CAD / Tokens &amp; +50 Bonus
            </h4>
            <p>Unlock chat &amp; unlimited video at $15 CAD/mo or invite a friend for +50 Free Tokens each.</p>
          </div>
        </div>

        {!config?.hideDemoLogins && (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
            <strong>Quick Test / Demo Accounts</strong> (set <code>HIDE_DEMO_LOGINS=true</code> in Azure to hide for launch):
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleLogin(null, 'maya@datefinder.ca', 'demo1234')}
            >
              Demo 1: @MayaArchTO
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleLogin(null, 'liam@datefinder.ca', 'demo1234')}
            >
              Demo 2: @LiamJazzMTL
            </button>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => handleLogin(null, 'admin@talkdate.ca', 'admin1234')}
            >
              Site Admin Login
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Right Auth Card */}
      <div className="card">
        <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
          <button
            type="button"
            className={`btn ${mode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            Create Account
          </button>
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div
            style={{
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              color: '#be123c',
              padding: '10px 14px',
              borderRadius: 12,
              fontSize: '0.88rem',
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.84rem', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <input
                type="checkbox"
                checked={loginAcceptedTerms}
                onChange={(e) => setLoginAcceptedTerms(e.target.checked)}
                style={{ width: 18, height: 18, marginTop: 2 }}
                required
              />
              <span>
                I confirm I am <strong>19 years of age or older</strong> and agree to TalkDate&apos;s{' '}
                <a href="/terms" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Terms of Service (19+)</a>,{' '}
                <a href="/payment-terms" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Payment Terms</a>, and{' '}
                <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Privacy Policy</a>.
              </span>
            </label>
            <button className="btn btn-primary" type="submit" disabled={loading || !loginAcceptedTerms}>
              {loading ? 'Signing in...' : 'Sign In to TalkDate (19+)'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowResetModal(true)}
              >
                Forgot Password?
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowDisputeModal(true)}
              >
                Suspended / IP Banned? Dispute
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Step indicator (2x2 grid on iPhone so it never stretches past screen width) */}
            <div className="auth-step-bar">
              {[
                { n: 1, label: '1. Identity' },
                { n: 2, label: '2. Photos & 500w' },
                { n: 3, label: '3. Matrix' },
                { n: 4, label: '4. $15 Plan' }
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n)}
                  style={{
                    padding: '9px 6px',
                    borderRadius: 10,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    minWidth: 0,
                    background: step === s.n ? '#ffe4e6' : 'var(--bg-subtle)',
                    border: step === s.n ? '1.5px solid #e11d48' : '1px solid var(--border)',
                    color: step === s.n ? '#be123c' : 'var(--text-muted)'
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="soft-panel" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: '#be123c' }}>Privacy First:</strong> Only your <strong>Screen Name</strong> is
                  visible to other members. Your <strong>Legal Full Name</strong> is strictly private and only accessible to
                  site admins and credit card billing.
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>Public Screen Name (Visible to matches)</label>
                    <input
                      placeholder="e.g. MapleHiker28"
                      value={form.screenName}
                      onChange={(e) => setForm({ ...form, screenName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Legal Full Name (Private — Admin &amp; Card Billing Only)</label>
                    <input
                      placeholder="Never shown publicly"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Age (19+)</label>
                    <input
                      type="number"
                      min={19}
                      max={99}
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="you@example.ca"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="At least 6 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Location (City, Province)</label>
                    <select
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    >
                      {(config?.cities || ['Toronto, ON']).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Sex</label>
                    <select
                      value={form.sex}
                      onChange={(e) => setForm({ ...form, sex: e.target.value })}
                    >
                      {(config?.sexOptions || ['Female', 'Male']).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Gender Identity</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    >
                      {(config?.genderOptions || ['Woman', 'Man', 'Non-binary']).map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Preferred Partner Age Range</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="number"
                        min={18}
                        max={99}
                        value={form.agePrefMin}
                        onChange={(e) => setForm({ ...form, agePrefMin: Number(e.target.value) })}
                      />
                      <input
                        type="number"
                        min={18}
                        max={99}
                        value={form.agePrefMax}
                        onChange={(e) => setForm({ ...form, agePrefMax: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>

                <div className="field">
                  <label>Interested in Matching With (Gender Preferences)</label>
                  <div className="chip-grid">
                    {(config?.genderOptions || []).map((g) => (
                      <button
                        type="button"
                        key={g}
                        className={`chip ${form.interestedInGenders.includes(g) ? 'selected' : ''}`}
                        onClick={() => toggleGenderPref(g)}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
                  Continue to Photos &amp; 500-Word Bio →
                </button>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="field">
                  <label>Profile Photos (Up to 6 images)</label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={15} /> Upload Photos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        style={{ display: 'none' }}
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>
                      {form.photos.length} / 6 uploaded
                    </span>
                  </div>
                  {form.photos.length > 0 && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                      {form.photos.map((url, idx) => (
                        <div
                          key={url + idx}
                          style={{
                            position: 'relative',
                            width: 84,
                            height: 84,
                            borderRadius: 12,
                            overflow: 'hidden',
                            border: '1px solid var(--border-strong)'
                          }}
                        >
                          <img src={url} alt="Uploaded" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                photos: prev.photos.filter((_, i) => i !== idx)
                              }))
                            }
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              background: 'rgba(0,0,0,0.7)',
                              borderRadius: '50%',
                              width: 22,
                              height: 22,
                              display: 'grid',
                              placeItems: 'center'
                            }}
                          >
                            <Trash2 size={12} color="#fda4af" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <label>Your Story (Minimum {minWords} words required)</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {config?.featureFlags?.aiBioCoach !== false && (
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => setShowBioCoach((v) => !v)}
                        >
                          Bio Coach
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => applyBioToGuidedCards(STARTER_BIO_DRAFT)}
                        title="Fill a starter 500+ word template you can personalize"
                      >
                        Starter Template
                      </button>
                    </div>
                  </div>
                  {showBioCoach && config?.featureFlags?.aiBioCoach !== false && (
                    <div className="soft-panel" style={{ background: '#fffbeb', borderColor: '#fde68a', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
                      <strong style={{ fontSize: '0.84rem', color: '#92400e' }}>500-Word Bio Coach — Answer 3 Quick Prompts</strong>
                      <input
                        placeholder="1. What are you most passionate about? (e.g. dogs, jazz, cooking)"
                        value={coachPassion}
                        onChange={(e) => setCoachPassion(e.target.value)}
                      />
                      <input
                        placeholder="2. What does your ideal weekend look like?"
                        value={coachWeekend}
                        onChange={(e) => setCoachWeekend(e.target.value)}
                      />
                      <input
                        placeholder="3. What values matter most in a partner?"
                        value={coachValues}
                        onChange={(e) => setCoachValues(e.target.value)}
                      />
                      <button type="button" className="btn btn-primary btn-sm" onClick={buildCoachedBio}>
                        Generate Personalized 500+ Word Bio
                      </button>
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="soft-panel" style={{ padding: 10 }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#be123c', display: 'block', marginBottom: 4 }}>
                        1. My Story &amp; Passions (~170 words)
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Who are you, what lights you up, and what are you passionate about?"
                        value={storyPart1}
                        onChange={(e) => syncGuidedBio(e.target.value, storyPart2, storyPart3)}
                      />
                    </div>
                    <div className="soft-panel" style={{ padding: 10 }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#be123c', display: 'block', marginBottom: 4 }}>
                        2. My Ideal Weekend &amp; Lifestyle (~170 words)
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Describe a great Saturday morning, favorite hobbies, travel, or food spots..."
                        value={storyPart2}
                        onChange={(e) => syncGuidedBio(storyPart1, e.target.value, storyPart3)}
                      />
                    </div>
                    <div className="soft-panel" style={{ padding: 10 }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#be123c', display: 'block', marginBottom: 4 }}>
                        3. What I&apos;m Looking For (~170 words)
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Share your core values, communication style, and what a great partner looks like..."
                        value={storyPart3}
                        onChange={(e) => syncGuidedBio(storyPart1, storyPart2, e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginTop: 4 }}>
                    <span
                      style={{
                        color: currentWords >= minWords ? 'var(--emerald)' : '#e11d48',
                        fontWeight: 700
                      }}
                    >
                      {currentWords} / {minWords} words{' '}
                      {currentWords >= minWords
                        ? '✓ Requirement met!'
                        : `(${minWords - currentWords} more words needed)`}
                    </span>
                    <span style={{ color: 'var(--text-soft)' }}>{wordPct}%</span>
                  </div>
                  <div className="word-meter">
                    <div
                      className="word-meter-fill"
                      style={{
                        width: `${wordPct}%`,
                        background:
                          currentWords >= minWords
                            ? 'var(--emerald)'
                            : currentWords >= 250
                            ? 'var(--gold)'
                            : 'var(--primary)'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold"
                    disabled={loading}
                    onClick={handlePreviewSignup}
                  >
                    Browse Discover First
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => setStep(3)}
                  >
                    Continue to Hobbies →
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="field">
                  <label>Select Your Hobbies &amp; Interests ({form.hobbies.length} selected)</label>
                  <div className="chip-grid" style={{ maxHeight: 165, overflowY: 'auto', paddingRight: 4 }}>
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

                <div className="form-grid">
                  {Object.entries(config?.lifestyleOptions || {}).map(([key, options]) => (
                    <div className="field" key={key}>
                      <label style={{ textTransform: 'capitalize' }}>
                        {key.replace(/([A-Z])/g, ' $1')}
                      </label>
                      <select
                        value={form.lifestyle[key] || options[0]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            lifestyle: { ...form.lifestyle, [key]: e.target.value }
                          })
                        }
                      >
                        {options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', fontWeight: 700 }}>
                    <Sliders size={15} color="#fb7185" /> Compatibility Matrix Personality Sliders
                  </div>
                  {(config?.matrixDimensions || []).map((dim) => (
                    <div key={dim.key} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <span>{dim.lowLabel}</span>
                        <strong style={{ color: 'var(--text)' }}>
                          {dim.label}: {form.matrix[dim.key]}/10
                        </strong>
                        <span>{dim.highLabel}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={form.matrix[dim.key]}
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

                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => setStep(4)}
                  >
                    Continue to $15 CAD Membership →
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    background: 'linear-gradient(135deg, #fff1f2, #fef3c7)',
                    border: '1.5px solid #fecdd3',
                    borderRadius: 16,
                    padding: 18
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h3 style={{ fontSize: '1.25rem' }}>DateFinder All-Access</h3>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#b45309' }}>$15.00 CAD</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>per month • cancel anytime</div>
                    </div>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={15} color="#10b981" /> Full Compatibility Matrix &amp; Match Potential % breakdown
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={15} color="#10b981" /> Unlimited 1-on-1 messaging &amp; access to Paid Emoji Store
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={15} color="#10b981" /> Priority entry to Live Face-to-Face Video Dating Events
                    </li>
                  </ul>
                </div>

                <div className="field">
                  <label>Friend Referral Code (optional — get +50 Free Tokens!)</label>
                  <input
                    placeholder="e.g. TD-MAYA26"
                    value={form.referralCode}
                    onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.subscribeNow}
                    onChange={(e) => setForm({ ...form, subscribeNow: e.target.checked })}
                    style={{ width: 18, height: 18 }}
                  />
                  Activate $15.00 CAD/month membership now (or choose 1/3/6/12-month plans &amp; Tokens inside)
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.84rem', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <input
                    type="checkbox"
                    checked={form.acceptedTerms}
                    onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
                    style={{ width: 18, height: 18, marginTop: 2 }}
                    required
                  />
                  <span>
                    I confirm I am <strong>19 years of age or older</strong> and agree to TalkDate&apos;s{' '}
                    <a href="/terms" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Terms of Service (19+)</a>,{' '}
                    <a href="/payment-terms" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Payment &amp; Token Terms</a>,{' '}
                    <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>Privacy Policy</a>, and{' '}
                    <a href="/community-guidelines" target="_blank" rel="noreferrer" style={{ color: '#e11d48', fontWeight: 600 }}>AI Safety &amp; Community Rules</a>.
                  </span>
                </label>

                {currentWords < minWords && (
                  <div style={{ color: '#be123c', fontSize: '0.84rem', fontWeight: 600 }}>
                    Bio currently has {currentWords}/{minWords} words. You can finish it in Step 2 or enter in Preview Mode and finish later in Profile!
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
                    ← Back
                  </button>
                  {currentWords < minWords && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      disabled={loading}
                      onClick={handlePreviewSignup}
                    >
                      Preview Discover Now
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={loading || currentWords < minWords || !form.acceptedTerms}
                  >
                    {loading ? 'Creating Profile...' : 'Complete 19+ Sign Up & Join TalkDate'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
      <footer
        style={{
          gridColumn: '1 / -1',
          marginTop: 18,
          paddingTop: 18,
          borderTop: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--text-soft)'
        }}
      >
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
          <a href="/terms" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            Terms of Service (19+)
          </a>
          <a href="/payment-terms" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            Payment &amp; Token Terms
          </a>
          <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            Privacy Policy
          </a>
          <a href="/cookies" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            Cookie Policy
          </a>
          <a href="/community-guidelines" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}>
            Community Guidelines
          </a>
        </div>
        <div>
          &copy; {new Date().getFullYear()} <strong>Sarg Tech Group</strong>. All rights reserved. • TalkDate v{import.meta.env?.VITE_APP_VERSION || '1.0.0'} • Strictly 19+ Adults Only.
        </div>
      </footer>

      {showResetModal && (
        <div className="modal-backdrop" onClick={() => setShowResetModal(false)}>
          <form
            className="modal-card"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={resetStep === 1 ? handleSendResetCode : handleConfirmReset}
          >
            <h3 style={{ marginBottom: 8 }}>Reset Your Password</h3>
            {resetStep === 1 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label>Account Email</label>
                  <input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowResetModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Send 6-Digit Reset Code
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label>6-Digit Reset Code</label>
                  <input value={resetCode} onChange={(e) => setResetCode(e.target.value)} required />
                </div>
                <div className="field">
                  <label>New Password (6+ characters)</label>
                  <input type="password" value={resetNewPass} onChange={(e) => setResetNewPass(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setResetStep(1)}>
                    Back
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Update Password
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {showDisputeModal && (
        <div className="modal-backdrop" onClick={() => setShowDisputeModal(false)}>
          <form className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()} onSubmit={handlePublicDispute}>
            <h3 style={{ marginBottom: 8 }}>Dispute Suspension or IP Ban</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
              If your account or IP was suspended in error, explain your case below for Site Admin review.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Email</label>
                <input type="email" value={disputeEmail} onChange={(e) => setDisputeEmail(e.target.value)} required />
              </div>
              <div className="field">
                <label>Screen Name</label>
                <input placeholder="@YourScreenName" value={disputeScreen} onChange={(e) => setDisputeScreen(e.target.value)} />
              </div>
              <div className="field">
                <label>Why should this suspension be lifted?</label>
                <textarea rows={4} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowDisputeModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Submit Appeal
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
