// Comprehensive, production-grade legal documents for TalkDate (operated by Sarg Tech Group).
// Rendered identically by both the React in-app LegalView and Express public HTML routes
// (/terms, /payment-terms, /privacy, /cookies, /community-guidelines).

export const LEGAL_UPDATED = 'December 27, 2026';
export const COMPANY_NAME = 'Sarg Tech Group';
export const APP_NAME = 'TalkDate';
export const SUPPORT_EMAIL = 'support@sargtechgroup.com';
export const PRIVACY_EMAIL = 'privacy@sargtechgroup.com';
export const LEGAL_EMAIL = 'legal@sargtechgroup.com';

export const LEGAL_DOCS = {
  tos: {
    slug: 'terms',
    title: 'Terms of Service (19+ Adults Only)',
    subtitle: `Effective ${LEGAL_UPDATED} • Operated by ${COMPANY_NAME} • Governing Law: Canada`,
    sections: [
      {
        heading: '1. Binding Legal Agreement & Acceptance of Terms',
        paragraphs: [
          `These Terms of Service ("Terms", "Agreement") constitute a legally binding contract between you ("User", "Member", "you", "your") and ${COMPANY_NAME} ("Company", "we", "us", "our"), the owner and operator of the ${APP_NAME} web application, progressive web app (PWA), Android application, iOS application, application programming interfaces (APIs), live Video Dating Events, and all related services, features, and software (collectively, the "Service").`,
          `By creating an account, clicking "I Agree", checking the 19+ confirmation box during registration or sign-in, purchasing a membership, Token bundle, or Paid Emoji Pack, entering any Video Dating Event, or otherwise accessing or using any portion of the Service, you acknowledge that you have read, understood, and unconditionally agree to be bound by these Terms, as well as our Payment, Subscription, Token & Receipt Terms, Privacy Policy, Cookie & Local Storage Policy, and Community Guidelines & AI Safety Policy, all of which are incorporated herein by reference.`,
          'If you do not agree to every term, condition, representation, and restriction set forth in this Agreement, you must immediately cease accessing and using the Service and uninstall any mobile application from your devices.'
        ]
      },
      {
        heading: '2. Strict 19+ Age Eligibility & Legal Representations',
        paragraphs: [
          `${APP_NAME} is strictly and exclusively restricted to consenting adults who are nineteen (19) years of age or older. This 19+ threshold applies across all Canadian provinces and territories and all international jurisdictions from which the Service is accessed, regardless of whether the local age of majority in a particular region is 18.`,
          'By registering an account or logging into the Service, you explicitly represent, warrant, and covenant on an ongoing basis that: (a) you are at least nineteen (19) years of age; (b) you possess the full legal right, capacity, and authority to enter into and perform this Agreement; (c) you are not barred from using online dating or communication services under the laws of Canada, the United States, or any other applicable jurisdiction; (d) you have never been convicted of, pled guilty or no contest to, or been charged with an indictable offense, felony, violent crime, sexual offense, domestic abuse, stalking, harassment, or any offense involving a minor, nor are you required to register as a sex offender in any national, provincial, state, or local registry; and (e) you have not previously been permanently banned or IP-suspended from the Service without receiving an approved written reinstatement through our official Dispute process.',
          'We maintain absolute zero tolerance for underage participation. Any account suspected of belonging to, or being used by, an individual under the age of 19 will be immediately and permanently terminated without notice or refund, associated IP addresses may be blocked, and where required or permitted by applicable child protection statutes, relevant law enforcement authorities will be notified.'
        ]
      },
      {
        heading: '3. Account Registration, Screen Name Privacy & Private Legal Identity',
        paragraphs: [
          'To register for an account, you must provide truthful, accurate, current, and complete registration details, including your private Legal Full Name, a valid email address, your true age (19+), city and province of residence, sex, gender identity, and a unique public Screen Name (@ScreenName).',
          `Your privacy is a core pillar of ${APP_NAME}. Your public @ScreenName is the sole identifier shown to other members across Discovery cards, Compatibility Matrix profiles, 1-on-1 Messages, Video Dating Event room rosters, live video overlays, and floating reactions. Your Legal Full Name, email address, IP address, and billing receipts are strictly classified as Non-Public Administrative & Billing Information and are accessible solely to authorized ${COMPANY_NAME} Site Administrators and secure payment processors for identity verification, billing administration, fraud prevention, safety investigations, and compliance with lawful legal requests.`,
          'You are strictly responsible for safeguarding your account password and device access. You must notify us immediately if you suspect any unauthorized access or compromise of your account. Creating duplicate accounts, sharing accounts among multiple individuals, transferring or selling an account, or registering a new account to circumvent a suspension or IP ban is strictly prohibited and constitutes a material breach of these Terms.'
        ]
      },
      {
        heading: '4. Authentic 500-Word Profiles, Multi-Photo Uploads & Content License',
        paragraphs: [
          `${APP_NAME} is engineered for intentional, substantive human connection. Every member is required during sign-up to compose an authentic personal biography of at least five hundred (500) words and may upload multiple personal photographs. You agree that all biographical text, hobby selections, lifestyle disclosures, compatibility matrix sliders, and photographs ("User Content") accurately and truthfully represent you.`,
          'You may not upload photographs of other people without their consent, stock imagery presented as yourself, heavily altered or AI-fabricated personas intended to deceive, images containing nudity, sexually explicit acts, violence, hate symbols, watermarks advertising third-party websites, or images depicting minors (even family members or children in the background of profile photos).',
          `You retain full ownership of the intellectual property rights in your User Content. However, by submitting, posting, uploading, or transmitting User Content on or through the Service, you grant ${COMPANY_NAME} a worldwide, non-exclusive, transferable, sublicensable, royalty-free license to host, store, reproduce, display, adapt (solely for technical resizing, compression, or formatting), transmit, distribute to other members in accordance with your privacy settings, and analyze via automated AI Safety Moderation solely for the purposes of operating, securing, moderating, and improving the Service. This license ends within a commercially reasonable period after you delete your User Content or terminate your account, except to the extent retained in our 7-Day Safety Archive, moderation logs, billing records, or backups required by law.`
        ]
      },
      {
        heading: '5. Compatibility Matrix & Match Potential Disclaimer',
        paragraphs: [
          `${APP_NAME} provides a proprietary Compatibility Matrix and Match Potential percentage breakdown based on self-reported hobbies, lifestyle preferences, demographic filters (age, location, sex, gender), and personality sliders. You acknowledge and agree that Match Potential scores are algorithmic estimates intended solely for informational and discovery purposes. ${COMPANY_NAME} makes no representation, guarantee, or warranty that any high Match Potential score will result in romantic compatibility, a successful date, emotional fulfillment, or personal safety.`
        ]
      },
      {
        heading: '6. Scheduled Video Dating Events, Direct Video Requests & 7-Day Safety Archive',
        paragraphs: [
          'The Service includes scheduled live Video Dating Events (which automatically open at their posted start time and automatically close at their posted end time, or earlier if closed by a Site Administrator) as well as direct 1-on-1 Video Date Requests from Event Room Rosters or Messages. Live video and audio may be transmitted peer-to-peer via WebRTC or via our encrypted HTTPS/WSS relay servers to preserve connectivity across mobile and residential networks.',
          'BY ENTERING ANY VIDEO DATING EVENT OR ACCEPTING ANY VIDEO DATE REQUEST, YOU EXPRESSLY CONSENT TO: (a) live camera and microphone capture and transmission to your paired partner; (b) continuous automated AI Safety Monitoring of text comments and periodic visual safety checks; and (c) the automatic creation and retention of a "7-Day Safety Archive" containing room identifiers, participant @ScreenNames, timestamps, in-call text chat transcripts, and up to four (4) periodic low-resolution safety snapshots per session.',
          'The 7-Day Safety Archive is maintained exclusively for trust, safety, complaint verification, and abuse investigation. Records are automatically purged seven (7) days after the session unless specifically flagged and preserved in connection with an open user complaint, administrative investigation, dispute, or lawful court order. You strictly agree NOT to secretly record, screenshot, redistribute, publish, or publicly share another member’s video feed, voice, or private messages without their explicit prior consent.'
        ]
      },
      {
        heading: '7. Automated AI Safety Moderation, Prohibited Conduct & Zero-Tolerance Policy',
        paragraphs: [
          'To protect all members, TalkDate deploys automated AI content filters across event listings, 1-on-1 messages, live video chat, and video feeds, supplemented by human Site Administration. You strictly agree that you will NOT use the Service to:',
          '• Express, promote, or transmit racism, racial slurs, ethnic hatred, xenophobia, antisemitism, Islamophobia, homophobia, transphobia, sexism, ableism, or any form of hate speech or discrimination;\n• Harass, intimidate, bully, stalk, threaten, coerce, defame, or verbally abuse any member or Site Administrator;\n• Display nudity, genitalia, sexually explicit acts, pornography, flashing, or inappropriate exposure on camera or in uploaded photos;\n• Solicit money, gift cards, wire transfers, cryptocurrency investments, escort services, or promote external commercial or adult platforms (such as OnlyFans, CashApp, Venmo, or third-party cam sites);\n• Engage in doxxing or disclose any individual’s private phone number, home address, workplace, financial data, or Legal Full Name;\n• Impersonate any person or entity, create fake/bot accounts, scrape member profiles, reverse-engineer our software, or interfere with servers, WebSockets, or security controls.',
          'Any message blocked by our AI filter is logged in our Flagged Messages queue with your @ScreenName, private Legal Full Name, IP address, category, and timestamp for administrative review.'
        ]
      },
      {
        heading: '8. Enforcement, Room Closures, Account Suspensions, IP Bans & User Disputes',
        paragraphs: [
          `${COMPANY_NAME} reserves the absolute right, at any time and with or without prior notice, to: (a) issue AI Safety Warnings; (b) remove any user from a Video Dating Event room; (c) immediately close any Video Dating Event room; (d) suspend or permanently terminate any user account; (e) ban any IP address or range of IP addresses; and (f) preserve and disclose evidence to law enforcement when we believe in good faith that a user poses a threat to safety or has violated Canadian or international law.`,
          'Fair Dispute & Appeal Rights: If your account or IP address is suspended, or if you believe an AI warning or moderation action was issued in error, you may submit a formal Dispute / Appeal through the Sign-In page Dispute button or the in-app Help, FAQ & Support Center. You may include a written explanation and supporting proof. Site Administrators review appeals in good faith and may approve the dispute (automatically restoring your account and unbanning your IP) or deny it with an administrative note. Decisions by Site Administration following appeal review are final.'
        ]
      },
      {
        heading: '9. User Safety Disclaimer & Offline Meeting Precautions',
        paragraphs: [
          `YOU ACKNOWLEDGE THAT ${COMPANY_NAME} DOES NOT CONDUCT CRIMINAL BACKGROUND CHECKS, SEX OFFENDER REGISTRY CHECKS, OR IN-PERSON IDENTITY VERIFICATION ON EVERY MEMBER. You are solely and exclusively responsible for your communications and interactions with other users, both online and offline. We strongly advise that you never send money or share financial details with anyone you meet online, keep initial conversations inside TalkDate, meet only in well-lit public places, arrange your own transportation, and inform a trusted friend or family member of your plans.`
        ]
      },
      {
        heading: '10. Intellectual Property Rights',
        paragraphs: [
          `All right, title, and interest in and to the Service—including all source code, algorithms, Compatibility Matrix scoring logic, user interface designs, graphics, trademarks, service marks ("TalkDate", "Sarg Tech Group"), logos, Paid Emoji Pack designs, and documentation—are and remain the sole and exclusive property of ${COMPANY_NAME} and its licensors. Nothing in these Terms grants you any right to copy, modify, distribute, sell, or lease any part of the Service or our trademarks without prior written permission.`
        ]
      },
      {
        heading: '11. Disclaimers of Warranties & Limitation of Liability',
        paragraphs: [
          'THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, STATUTORY, OR OTHERWISE, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, ACCURACY, OR UNINTERRUPTED, ERROR-FREE OPERATION. WE DO NOT WARRANT THAT VIDEO OR AUDIO CONNECTIONS WILL BE FREE FROM LATENCY, NETWORK INTERRUPTIONS, OR CARRIER RESTRICTIONS.',
          `TO THE FULLEST EXTENT PERMITTED BY APPLICABLE CANADIAN LAW, IN NO EVENT SHALL ${COMPANY_NAME}, ITS FOUNDERS, DIRECTORS, OFFICERS, EMPLOYEES, CONTRACTORS, OR AFFILIATES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES, INCLUDING LOSS OF DATA, LOSS OF GOODWILL, EMOTIONAL DISTRESS, BODILY INJURY, OR DAMAGES ARISING FROM THE CONDUCT OF ANY MEMBER ON OR OFF THE SERVICE. IN ALL CASES, ${COMPANY_NAME}’S TOTAL CUMULATIVE LIABILITY FOR ANY AND ALL CLAIMS RELATING TO THE SERVICE SHALL NOT EXCEED THE GREATER OF: (A) FIFTY CANADIAN DOLLARS ($50.00 CAD); OR (B) THE TOTAL AMOUNT ACTUALLY PAID BY YOU TO ${COMPANY_NAME} IN THE THREE (3) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO THE CLAIM.`
        ]
      },
      {
        heading: '12. Indemnification, Force Majeure, Severability & Governing Law',
        paragraphs: [
          `You agree to defend, indemnify, and hold harmless ${COMPANY_NAME} and its affiliates, officers, and personnel from and against any claims, liabilities, damages, losses, and reasonable legal fees arising out of or relating to: (a) your User Content; (b) your violation of these Terms or any law; (c) your interactions with other members; or (d) your infringement of any third-party rights.`,
          'Force Majeure: We shall not be liable for any failure or delay in performance resulting from causes beyond our reasonable control, including cloud provider outages, telecommunications failures, natural disasters, war, or governmental actions.',
          'Severability & Entire Agreement: If any provision of these Terms is held unenforceable by a court of competent jurisdiction, the remaining provisions shall remain in full force and effect. These Terms, together with all referenced policies, constitute the entire agreement between you and Sarg Tech Group.',
          `Governing Law & Contact: These Terms are governed by and construed in accordance with the federal laws of Canada and the laws of the province in which ${COMPANY_NAME} is registered, without regard to conflict-of-law principles. For legal notices or questions, contact ${LEGAL_EMAIL} or ${SUPPORT_EMAIL}.`
        ]
      }
    ]
  },

  payment: {
    slug: 'payment-terms',
    title: 'Payment, Subscription, Token & Receipt Terms (CAD)',
    subtitle: `Effective ${LEGAL_UPDATED} • All Prices in Canadian Dollars (CAD) • ${COMPANY_NAME}`,
    sections: [
      {
        heading: '1. Currency, Taxes & Membership Plan Increments (1 / 3 / 6 / 12 Months)',
        paragraphs: [
          `All prices displayed on the ${APP_NAME} web platform are stated in Canadian Dollars (CAD). Where purchases are completed through the Apple App Store or Google Play Store, prices may be presented in your local store currency based on store exchange rates.`,
          'TalkDate All-Access Memberships unlock unlimited 1-on-1 messaging, full Compatibility Matrix breakdowns, priority access to live Video Dating Events, and direct Video Date Requests. Memberships are offered in four flexible increments:',
          '• 1-Month Pass: $15.00 CAD (or 150 TalkDate Tokens)\n• 3-Month Plan: $40.00 CAD (Save $5.00 CAD — or 400 TalkDate Tokens)\n• 6-Month Plan: $75.00 CAD (Save $15.00 CAD — or 750 TalkDate Tokens)\n• 12-Month Annual VIP: $140.00 CAD (Save $40.00 CAD — or 1,400 TalkDate Tokens)',
          'Applicable Canadian federal and provincial taxes (including GST, HST, PST, or QST based on your billing province) may be calculated and displayed at checkout where required by law.'
        ]
      },
      {
        heading: '2. Recurring Billing, Auto-Renewal & Cancellation Rights',
        paragraphs: [
          'When you subscribe to a 1-, 3-, 6-, or 12-month membership using a credit card or debit card, you authorize Sarg Tech Group and our payment processor to automatically charge your designated payment method at the start of each billing cycle for the selected plan duration until you cancel.',
          'You may cancel auto-renewal at any time without penalty by navigating to "Plans, Tokens & Receipts" and clicking "Cancel Plan" (or via your Apple ID / Google Play subscription settings if purchased through a mobile store). To avoid being billed for the next term, you must cancel prior to your scheduled renewal date. Following cancellation, your membership remains active until the end of your current paid term; we do not provide prorated partial-period refunds for unused days except where expressly required by Canadian provincial consumer protection statutes.',
          'Memberships activated by redeeming TalkDate Tokens are prepaid fixed-term passes and do NOT automatically charge a credit card upon expiration.'
        ]
      },
      {
        heading: '3. TalkDate Tokens & Paid Emoji Packs (Digital Virtual Goods)',
        paragraphs: [
          'TalkDate offers prepaid virtual Token Bundles purchasable in CAD (Starter Pouch: 50 Tokens for $5.00 CAD; Monthly Pass Bundle: 150 Tokens for $15.00 CAD; Romance Plus Bundle: 350 Tokens for $30.00 CAD; VIP Vault Bundle: 750 Tokens for $60.00 CAD) as well as animated Paid Emoji Packs ($2.99 to $5.99 CAD or 30 to 60 Tokens per pack) usable in 1-on-1 chat and live Video Dating Event reactions.',
          'Tokens and Paid Emoji Packs are limited, revocable, non-exclusive, non-transferable licenses to use digital features strictly inside TalkDate. They are NOT currency, stored-value cards, securities, or property; they hold zero cash value outside the Service, cannot be redeemed for Canadian dollars or any other currency, and cannot be traded, gifted for cash, or transferred between user accounts.',
          `We reserve the right to adjust pricing, Token bundle amounts, or Paid Emoji Pack offerings prospectively at any time, provided that any price change for an active auto-renewing subscription will be communicated to you in advance before your next renewal date.`
        ]
      },
      {
        heading: '4. Official Receipts, Private Billing Identity & Recordkeeping',
        paragraphs: [
          'Upon completion of any membership payment, Token bundle purchase, Paid Emoji Pack unlock, or Site Admin credit grant, TalkDate automatically generates a numbered Official Receipt containing the Receipt ID, date and time, itemized description, payment method (Card CAD, TalkDate Tokens, or Admin Credit), billing name, and total amount paid.',
          'You may view, print, or save PDF copies of your Official Receipts at any time under "Plans, Tokens & Receipts". Your Legal Full Name is used solely on private billing records, payment processing, and Official Receipts and is never shown publicly to other members.'
        ]
      },
      {
        heading: '5. Refund Policy, Mobile App Stores & Chargebacks',
        paragraphs: [
          'Because TalkDate memberships, Tokens, and Paid Emoji Packs are digital services delivered and unlocked immediately upon purchase, all completed transactions are final and non-refundable, except: (a) in the event of a verified duplicate billing error caused by our system; (b) where required by applicable Canadian consumer protection laws; or (c) as governed by Apple App Store or Google Play Store refund policies for purchases made inside the iOS or Android mobile apps.',
          'For purchases made via Apple App Store (StoreKit) or Google Play Billing, Apple or Google acts as the merchant of record and handles all billing, renewals, cancellations, and refund requests under their respective terms.',
          `If you experience any billing error, missing Tokens, or unauthorized charge, please submit a Billing Issue via the in-app Help, FAQ & Support Center or email ${SUPPORT_EMAIL} before filing a credit card chargeback. Filing a fraudulent or bad-faith chargeback for legitimate services consumed may result in immediate account suspension, forfeiture of digital balances, and an IP ban.`
        ]
      },
      {
        heading: '6. Effect of Account Termination or Suspension on Balances',
        paragraphs: [
          'If you voluntarily delete your account, or if your account is suspended or terminated for breaching our Terms of Service or Community Guidelines (including racism, hate speech, harassment, explicit video conduct, scams, or underage misrepresentation), any remaining subscription days, unused TalkDate Tokens, and unlocked Paid Emoji Packs are permanently forfeited with no refund or credit.'
        ]
      }
    ]
  },

  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy (PIPEDA & Canadian Privacy Compliant)',
    subtitle: `Effective ${LEGAL_UPDATED} • Data Controller: ${COMPANY_NAME}`,
    sections: [
      {
        heading: '1. Overview & Commitment to Canadian Privacy Standards',
        paragraphs: [
          `${COMPANY_NAME} ("we", "us", "our") is committed to protecting the privacy, confidentiality, and security of the personal information entrusted to us by members of ${APP_NAME}. This Privacy Policy is designed to comply with Canada’s Personal Information Protection and Electronic Documents Act (PIPEDA) and substantially similar provincial privacy legislation (including Alberta PIPA, British Columbia PIPA, and Quebec Law 25).`,
          'This Policy explains what personal information we collect, how we use and safeguard it, how we enforce strict separation between your public @ScreenName and private Legal Full Name, how our 7-Day Video Safety Archive operates, and how you can exercise your privacy rights.'
        ]
      },
      {
        heading: '2. Categories of Personal Information We Collect',
        paragraphs: [
          'We collect only the personal information reasonably necessary to operate a safe, authentic 19+ dating and live video platform:',
          '• Private Registration & Billing Information: Legal Full Name, email address, securely hashed password (bcrypt), payment/receipt records, Token balances, and subscription history.\n• Public Profile & Compatibility Matrix Information: Unique public @ScreenName, age (19+), city and province, sex, gender identity, partner gender/age preferences, selected hobbies, lifestyle attributes, personality matrix slider values, 500+ word biography, and uploaded profile photos.\n• Communications & Video Dating Data: 1-on-1 text messages, Paid Emoji reactions, live Video Dating Event room presence, in-call text chat transcripts, and periodic low-resolution safety snapshots captured during active video dates.\n• Trust, Safety & Moderation Records: Flagged/blocked message logs, submitted user issues and uploaded proof screenshots, suspension/IP ban disputes, and Site Admin moderation notes.\n• Technical & Device Information: IP address (used for security, fraud prevention, and IP-level bans), browser/OS metadata, and optional Web Push or mobile push notification tokens.'
        ]
      },
      {
        heading: '3. Strict Public vs. Non-Public Privacy Architecture',
        paragraphs: [
          `A core architectural safeguard of ${APP_NAME} is strict API-level redaction. Whenever your profile is returned to other members (in Discover, Matches, Chat, Video Dating Event Room Rosters, or Video Date Requests), our server strips your Legal Full Name, email address, IP address, billing history, Token balance, and password hash. Other members can ONLY see your @ScreenName and public dating profile.`,
          'Only authorized Site Administrators accessing the role-protected Admin Dashboard can view private Legal Full Names, emails, IP addresses, and billing records strictly for billing support, safety enforcement, dispute resolution, and legal compliance.'
        ]
      },
      {
        heading: '4. How We Use Personal Information',
        paragraphs: [
          'We use your personal information exclusively to: (a) create, authenticate, and manage your 19+ account; (b) calculate Compatibility Matrix and Match Potential scores; (c) enable 1-on-1 messaging, Paid Emojis, scheduled Video Dating Events, and direct Video Date Requests; (d) process CAD memberships, Token bundles, and generate Official Receipts; (e) deliver optional push notifications for matches, messages, and incoming video date requests; (f) operate automated AI Safety Monitoring to block racism, hate speech, harassment, scams, and explicit conduct; (g) investigate user complaints, proofs, and disputes; and (h) comply with Canadian legal obligations.'
        ]
      },
      {
        heading: '5. 7-Day Video Safety Archive & Data Retention Schedule',
        paragraphs: [
          'To protect members during live face-to-face Video Dating Events, session records (participants, timestamps, in-call text transcripts, and up to four periodic safety snapshots) are retained in our encrypted database for exactly seven (7) days and are automatically deleted upon expiration, unless explicitly attached to an open safety complaint, dispute, or legal preservation request.',
          'Account profile data and messages are retained while your account remains active. Billing receipts and tax records are retained for up to seven (7) years as required by Canadian tax and accounting regulations. Flagged safety logs and banned IP records may be retained as necessary to prevent repeat abuse and protect our community.'
        ]
      },
      {
        heading: '6. Data Sharing, Cloud Infrastructure & Zero Sale of Personal Data',
        paragraphs: [
          `${COMPANY_NAME} DOES NOT SELL, RENT, OR TRADE YOUR PERSONAL INFORMATION, PHOTOS, OR PRIVATE MESSAGES TO ADVERTISERS, DATA BROKERS, OR MARKETING NETWORKS.`,
          'We share personal information only with trusted infrastructure sub-processors required to deliver the Service—including Microsoft Azure App Service and Azure Cosmos DB (cloud hosting and database), payment processors (such as Helcim, Apple App Store, or Google Play Billing), push notification gateways, and optional AI vision safety APIs—all bound by strict confidentiality and data security obligations. We may also disclose information where required by a valid Canadian subpoena, warrant, court order, or to prevent imminent physical harm.'
        ]
      },
      {
        heading: '7. Security Safeguards, Cross-Border Processing & Breach Response',
        paragraphs: [
          'We implement industry-standard administrative, technical, and physical safeguards, including TLS/HTTPS encryption for all web and API traffic, WSS encryption for real-time WebSockets, DTLS/SRTP encryption for WebRTC video streams, salted bcrypt password hashing, role-based Admin access controls, and IP-level abuse blocking.',
          'Some cloud or TURN/relay infrastructure providers may process encrypted traffic across North American data centers. In the event of a security breach involving personal information that creates a real risk of significant harm, we will notify affected members and the Office of the Privacy Commissioner of Canada in accordance with PIPEDA breach reporting obligations.'
        ]
      },
      {
        heading: '8. Your Privacy Rights & Contacting Our Privacy Officer',
        paragraphs: [
          'Under PIPEDA and provincial privacy laws, you have the right to: (a) request access to the personal information we hold about you; (b) request correction of inaccurate information; (c) manage or revoke Push Notification and Cookie preferences; (d) request permanent deletion of your account; and (e) challenge our compliance with this Privacy Policy or lodge a complaint with the Office of the Privacy Commissioner of Canada.',
          `To submit any privacy inquiry or deletion request, contact our Privacy Officer at ${PRIVACY_EMAIL} or through the in-app Help, FAQ & Support Center.`
        ]
      }
    ]
  },

  cookies: {
    slug: 'cookies',
    title: 'Cookie & Local Storage Policy',
    subtitle: `Effective ${LEGAL_UPDATED} • ${COMPANY_NAME}`,
    sections: [
      {
        heading: '1. How TalkDate Uses Cookies & Browser Local Storage',
        paragraphs: [
          'Cookies and browser Local Storage are small data records stored locally on your phone or computer when you access TalkDate. We use them sparingly and transparently to deliver a fast, secure, app-like experience without intrusive third-party ad tracking.'
        ]
      },
      {
        heading: '2. Categories of Storage Used',
        paragraphs: [
          '• Strictly Necessary Storage (Always Active): Stores your encrypted authentication session token (JWT), security state, and your Cookie Consent preference ("talkdate_cookie_consent_v1"). These are required for sign-in, security, and core functionality.\n• Functional & Notification Preferences (Optional): Stores your Push Notification registration, Service Worker cache for PWA mobile installation, and in-app UI state.'
        ]
      },
      {
        heading: '3. Zero Third-Party Advertising Cookies',
        paragraphs: [
          'TalkDate does NOT load third-party advertising networks, cross-site tracking pixels, or behavioral retargeting cookies.'
        ]
      },
      {
        heading: '4. Controlling Your Preferences',
        paragraphs: [
          'When you first visit TalkDate, our Cookie Consent Banner allows you to choose "Essential Only" or "Accept All Cookies". You can also clear cookies and Local Storage at any time through your browser or device settings; clearing Strictly Necessary storage will sign you out of your account.'
        ]
      }
    ]
  },

  guidelines: {
    slug: 'community-guidelines',
    title: 'Community Guidelines, Anti-Racism & AI Safety Policy',
    subtitle: `Effective ${LEGAL_UPDATED} • Zero-Tolerance Safety Standards • ${COMPANY_NAME}`,
    sections: [
      {
        heading: '1. Respect, Inclusion & Zero Tolerance for Racism or Hate Speech',
        paragraphs: [
          `${APP_NAME} exists to foster authentic, respectful adult relationships across Canada and beyond. We enforce strict zero tolerance for racism, racial slurs, ethnic or national-origin hatred, antisemitism, Islamophobia, homophobia, transphobia, sexism, or derogatory attacks against any protected group.`,
          'Our automated AI filter screens messages, live video chats, and event titles in real time. Attempting to send racist or hateful language results in immediate message blocking, permanent logging in the Admin Flagged Messages queue, and account suspension or IP ban.'
        ]
      },
      {
        heading: '2. Harassment, Threats & Consent',
        paragraphs: [
          'No means no. Repeated unwanted contact, verbal abuse, threats of violence, coercive demands, sexual harassment, or bullying are strictly forbidden. Treat every match with the same courtesy you would expect in person.'
        ]
      },
      {
        heading: '3. Appropriate Conduct on Live Video Dating Events',
        paragraphs: [
          'All participants in Video Dating Events and direct Video Date Requests must remain appropriately clothed and respectful on camera. Nudity, sexually explicit acts, flashing, weapons, drug abuse, or offensive gestures are strictly prohibited.',
          'Our AI Safety Monitor continuously monitors live video rooms (Strike 1: formal warning; Strike 2 or severe violation: immediate automatic removal). Either participant may also tap "Flag to AI" at any moment to immediately end the session, protect themselves, and alert Site Admins with the 7-day Video Date archive.'
        ]
      },
      {
        heading: '4. No Scams, Financial Solicitation, or Doxxing',
        paragraphs: [
          'Never ask other members for money, loans, gift cards, CashApp/Venmo transfers, or cryptocurrency investments, and never promote commercial or adult sites (such as OnlyFans or escorting). Do not post or threaten to expose another person’s phone number, home address, workplace, or Legal Full Name.'
        ]
      },
      {
        heading: '5. Reporting With Proof, Complaint Tracking & Fair Appeals',
        paragraphs: [
          'If you encounter a violation, report it immediately under "Help, FAQ & Support". You may upload screenshot proof and attach any recent 7-day Video Date archive ID, then monitor your live Complaint Status (Open → Under Review → Resolved).',
          'Site Admins can inspect a reported user’s flagged comments and 7-day video participation, close rooms, suspend accounts, or ban IP addresses. Any member who believes they were suspended in error may submit a Dispute / Appeal for human administrative review.'
        ]
      }
    ]
  }
};
