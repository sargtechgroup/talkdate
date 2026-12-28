// Shared comprehensive legal documents for TalkDate (operated by Sarg Tech Group).
// Rendered identically by both the React in-app LegalView and Express public HTML routes (/terms, /payment-terms, /privacy, /cookies, /community-guidelines).

export const LEGAL_UPDATED = 'December 27, 2026';
export const COMPANY_NAME = 'Sarg Tech Group';
export const APP_NAME = 'TalkDate';
export const SUPPORT_EMAIL = 'support@sargtechgroup.com';
export const PRIVACY_EMAIL = 'privacy@sargtechgroup.com';

export const LEGAL_DOCS = {
  tos: {
    slug: 'terms',
    title: 'Terms of Service (19+ Adults Only)',
    subtitle: `Effective ${LEGAL_UPDATED} • Operated by ${COMPANY_NAME} • Governing Law: Canada`,
    sections: [
      {
        heading: '1. Acceptance of Terms & Binding Agreement',
        paragraphs: [
          `Welcome to ${APP_NAME}, an online dating, compatibility matching, and live video dating platform owned and operated by ${COMPANY_NAME} ("we", "us", "our"). By creating an account, signing in, accessing our website, or downloading our Android or iOS mobile applications (collectively, the "Service"), you confirm that you have read, understood, and agree to be legally bound by these Terms of Service ("Terms"), our Payment & Token Terms, our Privacy Policy, our Cookie Policy, and our Community Guidelines.`,
          'If you do not agree to every provision of these Terms, you must not access or use the Service.'
        ]
      },
      {
        heading: '2. Strict 19+ Age Eligibility',
        paragraphs: [
          `${APP_NAME} is strictly restricted to adults aged nineteen (19) years or older. By registering or signing in, you represent and warrant that: (a) you are at least 19 years of age; (b) you have the full legal capacity to enter into a binding contract; (c) you are not prohibited from using the Service under Canadian law or any other applicable jurisdiction; and (d) you have never been convicted of or charged with a sexual offense, violent felony, or crime involving a minor.`,
          'We enforce zero tolerance for underage accounts. Any account suspected of belonging to an individual under 19 will be immediately suspended without refund, its IP address may be banned, and where required by law, relevant authorities will be notified.'
        ]
      },
      {
        heading: '3. Account Identity, Screen Name Privacy & Security',
        paragraphs: [
          'During registration you must provide a truthful Legal Full Name, valid email address, and date/age verification, along with a unique public Screen Name (@ScreenName). Your Legal Full Name is stored strictly as private non-public information accessible only to authorized Site Administrators for safety verification, fraud prevention, legal compliance, and credit card billing. Other members only see your @ScreenName.',
          'You are responsible for maintaining the confidentiality of your login credentials and for all activity occurring under your account. You may not share, transfer, sell, or maintain multiple accounts to evade a suspension or IP ban.'
        ]
      },
      {
        heading: '4. Authentic 500-Word Profiles & User Content License',
        paragraphs: [
          `To foster genuine, intentional relationships, ${APP_NAME} requires every member to write an authentic personal description of at least 500 words and upload only genuine photographs of themselves. You retain ownership of the text, photos, and messages you post ("User Content"), but you grant ${COMPANY_NAME} a worldwide, non-exclusive, royalty-free, revocable license to host, display, resize, transmit, and moderate your User Content solely as necessary to operate, secure, and improve the Service.`,
          'You represent that you have all legal rights to any images or text you upload and that your User Content does not infringe any third-party copyright, privacy, or publicity rights.'
        ]
      },
      {
        heading: '5. Live Video Dating Events, Direct Video Requests & 7-Day Safety Archive',
        paragraphs: [
          `${APP_NAME} offers scheduled Video Dating Events (which automatically open and close according to their posted From–To schedule) and direct 1-on-1 Video Date Requests. By joining any Video Dating Event or accepting a Video Date Request, you explicitly consent to: (a) real-time camera and microphone transmission; (b) automated AI Safety Monitoring for policy violations; and (c) temporary retention of session metadata, in-call text transcripts, and periodic low-resolution safety snapshots for up to seven (7) days ("7-Day Safety Archive").`,
          'The 7-Day Safety Archive exists solely to investigate user complaints, safety flags, or legal inquiries and is automatically and permanently purged after 7 days unless preserved for an active safety investigation.'
        ]
      },
      {
        heading: '6. Automated AI Monitoring & Prohibited Conduct',
        paragraphs: [
          'You agree NOT to engage in: (a) racism, racial slurs, xenophobia, hate speech, or discrimination; (b) harassment, bullying, stalking, threats, or abusive language; (c) nudity, explicit sexual acts, pornography, or inappropriate attire on live video; (d) scams, financial solicitation, cryptocurrency pitches, escorting, OnlyFans/CashApp promotion, or commercial spam; (e) doxxing or sharing another person’s phone number, address, or legal identity without consent; or (f) attempting to bypass our security controls, AI moderation filters, or IP bans.',
          'Flagged or blocked messages are logged for Site Administration review and may result in immediate account suspension or IP ban.'
        ]
      },
      {
        heading: '7. Enforcement, Room Closure, IP Bans & User Disputes',
        paragraphs: [
          `${COMPANY_NAME} and its Site Administrators reserve the right to close any Video Dating Event room, remove any content, suspend or permanently terminate any account, or ban any IP address at our discretion to protect member safety and platform integrity.`,
          'If your account or IP address is suspended, you have the right to submit a formal Dispute / Appeal (including supporting explanation or proof) via the Dispute form on the Sign-In page or Help Center. Site Administrators will review disputes in good faith and may restore accounts or unban IPs where warranted.'
        ]
      },
      {
        heading: '8. Safety Disclaimer & No Criminal Background Checks',
        paragraphs: [
          `${COMPANY_NAME} DOES NOT CONDUCT CRIMINAL BACKGROUND CHECKS OR IDENTITY VERIFICATION ON EVERY MEMBER. You are solely responsible for your interactions with other members both online and in person. Always exercise caution, protect your personal and financial information, meet in public places, and inform a friend or family member before meeting anyone offline.`
        ]
      },
      {
        heading: '9. Intellectual Property, Warranties & Limitation of Liability',
        paragraphs: [
          `All software, branding, logos, compatibility matrix algorithms, paid emoji artwork, and site designs are the exclusive property of ${COMPANY_NAME}. The Service is provided "AS IS" and "AS AVAILABLE" without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or uninterrupted availability.`,
          `To the maximum extent permitted by Canadian law, ${COMPANY_NAME}, its directors, employees, and affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or for the conduct of any user on or off the Service. Our total aggregate liability for any claim arising from the Service shall not exceed the total CAD amount you paid to ${COMPANY_NAME} in the three (3) months preceding the claim.`
        ]
      },
      {
        heading: '10. Governing Law, Changes & Contact',
        paragraphs: [
          'These Terms are governed by the laws of Canada and the applicable province of residence of Sarg Tech Group, without regard to conflict-of-law principles. We may update these Terms from time to time; continued use after updates constitutes acceptance.',
          `Questions regarding these Terms may be sent to ${SUPPORT_EMAIL} or via the in-app Help & Support Center.`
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
        heading: '1. Currency, Membership Increments & Pricing',
        paragraphs: [
          `All prices on ${APP_NAME} are displayed and billed in Canadian Dollars (CAD), unless converted by Apple App Store or Google Play into your local store currency. All-Access Membership plans are offered in four increments:`,
          '• 1-Month Pass: $15.00 CAD (or 150 TalkDate Tokens)\n• 3-Month Plan: $40.00 CAD (or 400 TalkDate Tokens)\n• 6-Month Plan: $75.00 CAD (or 750 TalkDate Tokens)\n• 12-Month Annual VIP: $140.00 CAD (or 1,400 TalkDate Tokens)',
          'Applicable Canadian federal and provincial sales taxes (GST/HST/PST/QST) may be added where required by law.'
        ]
      },
      {
        heading: '2. Automatic Renewal & Cancellation Policy',
        paragraphs: [
          'Card-billed memberships automatically renew at the end of each 1-, 3-, 6-, or 12-month billing period for the same duration at the then-current rate unless you cancel before your renewal date. You may cancel auto-renewal at any time inside "Plans, Tokens & Receipts" with one click. Upon cancellation, you retain full access until the end of your current paid period; no partial-month prorated refunds are issued for unused days unless required by law.',
          'Memberships activated using TalkDate Tokens grant fixed-term access for the selected duration and do not automatically charge a credit card upon expiration.'
        ]
      },
      {
        heading: '3. TalkDate Tokens & Paid Emoji Packs (Virtual Goods)',
        paragraphs: [
          'TalkDate Tokens (available in 50, 150, 350, and 750 Token bundles) and Paid Emoji Packs ($2.99–$5.99 CAD or 30–60 Tokens) are licensed, limited, non-transferable virtual digital items usable exclusively inside TalkDate. Tokens and Paid Emojis have zero monetary value outside the Service, cannot be exchanged for cash, and cannot be transferred or resold between users.',
          'Because digital items and Paid Emoji Packs are delivered and unlocked immediately upon purchase, all Token and Paid Emoji purchases are final and non-refundable except where mandated by applicable Canadian consumer protection legislation.'
        ]
      },
      {
        heading: '4. Official Receipts & Private Billing Records',
        paragraphs: [
          'Every CAD payment, Token purchase, Paid Emoji unlock, and Admin credit generates an Official Receipt with a unique Receipt ID, timestamp, itemized description, payment method, and total amount paid. You may view, print, or save PDF copies of your receipts at any time inside "Plans, Tokens & Receipts". Your Legal Full Name is used solely on private billing records and receipts and is never disclosed to other members.'
        ]
      },
      {
        heading: '5. Apple App Store & Google Play Billing',
        paragraphs: [
          'If you purchase a subscription, Token bundle, or Paid Emoji Pack through the Apple App Store (iOS) or Google Play Store (Android), your payment is processed by Apple or Google under their respective Store Terms. To cancel or request a refund for a mobile store purchase, you must manage your subscription directly through your Apple ID or Google Play account settings.'
        ]
      },
      {
        heading: '6. Account Suspension, Chargebacks & Billing Disputes',
        paragraphs: [
          'If your account is suspended or terminated for violating our Terms of Service or Community Guidelines (including racism, harassment, scams, or underage misrepresentation), you forfeit any remaining subscription period, unused Tokens, and unlocked Paid Emojis without refund.',
          `If you notice an unauthorized or erroneous charge, please submit a Billing Issue via the in-app Help Center or email ${SUPPORT_EMAIL} before initiating a bank chargeback so we can investigate and resolve it promptly. Fraudulent chargebacks may result in immediate account suspension and IP ban.`
        ]
      }
    ]
  },

  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy (PIPEDA Aligned)',
    subtitle: `Effective ${LEGAL_UPDATED} • Data Controller: ${COMPANY_NAME}`,
    sections: [
      {
        heading: '1. Our Commitment to Your Privacy',
        paragraphs: [
          `${COMPANY_NAME} respects your privacy and complies with Canada’s Personal Information Protection and Electronic Documents Act (PIPEDA) and applicable provincial privacy laws. This Privacy Policy explains what information we collect, how we strictly separate your public @ScreenName from your private Legal Full Name, and what rights you have over your data.`
        ]
      },
      {
        heading: '2. Information We Collect',
        paragraphs: [
          '• Private Registration & Billing Data: Legal Full Name, email address, encrypted password hash, billing receipts, and transaction history.\n• Public Dating Profile Data: Public @ScreenName, age (19+), city/province, sex, gender identity, partner preferences, hobbies, compatibility matrix sliders, 500-word bio, and uploaded profile photos.\n• Communications & Safety Data: 1-on-1 messages, Paid Emoji reactions, live Video Dating Event chat transcripts, periodic safety frames (7-day archive), submitted complaints/proofs, and disputes.\n• Technical & Security Data: IP address (used for fraud detection, security, and IP bans), browser/device type, and optional push notification subscription tokens.'
        ]
      },
      {
        heading: '3. Strict Public vs. Private Separation',
        paragraphs: [
          'Your Legal Full Name, email address, IP address, and billing history are NEVER exposed to other members through our user interface or public APIs. Other members only see your @ScreenName and dating profile details. Only authorized Site Administrators can view private legal names and IP addresses for billing support, safety enforcement, and legal compliance.'
        ]
      },
      {
        heading: '4. 7-Day Video Date Safety Archive & Automated AI Moderation',
        paragraphs: [
          'During Video Dating Events, our AI Safety Monitor analyzes text messages and periodic video frame snapshots to detect racism, hate speech, harassment, explicit/NSFW conduct, or scams. Session records (participants, timestamps, in-call chat transcript, and up to 4 safety snapshots) are stored for a maximum of seven (7) days and automatically deleted thereafter unless preserved for an open safety investigation or legal order.'
        ]
      },
      {
        heading: '5. How We Share & Protect Your Data',
        paragraphs: [
          `${COMPANY_NAME} NEVER sells your personal data, photos, or messages to advertisers or data brokers. We share data only with essential infrastructure and payment processors (such as Microsoft Azure cloud hosting, Azure Cosmos DB, payment gateways, and push notification services) bound by strict confidentiality obligations, or when required by Canadian law enforcement or court order.`,
          'All traffic is encrypted in transit via HTTPS/TLS and WSS, passwords are salted and hashed with bcrypt, and access to administrative data is strictly role-restricted.'
        ]
      },
      {
        heading: '6. Your Privacy Rights & Contacting Our Privacy Officer',
        paragraphs: [
          'Under PIPEDA, you have the right to: (a) access the personal information we hold about you; (b) correct inaccurate profile or billing details; (c) withdraw consent for optional push notifications or non-essential cookies; and (d) request deletion of your account and associated data (subject to statutory billing and safety retention requirements).',
          `To exercise any privacy right or contact our Privacy Officer, email ${PRIVACY_EMAIL} or submit a request in the Help & Support Center.`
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
        heading: '1. What Are Cookies & Local Storage?',
        paragraphs: [
          'Cookies and browser Local Storage are small data files saved on your device when you visit TalkDate. They allow the app to keep you securely signed in, remember your preferences, and deliver real-time chat and video dating reliably.'
        ]
      },
      {
        heading: '2. Categories of Cookies & Storage We Use',
        paragraphs: [
          '• Strictly Necessary (Always Active): Session authentication token (JWT in Local Storage), security/anti-abuse state, and your cookie consent choice. Without these, you cannot sign in or use TalkDate.\n• Functional & Notification Preferences (Optional): Remembers your Push Notification subscription state, camera/audio preferences, and mobile PWA install status.'
        ]
      },
      {
        heading: '3. Zero Third-Party Ad Tracking',
        paragraphs: [
          'TalkDate does NOT use third-party cross-site advertising trackers, behavioral ad pixels, or data-broker cookies.'
        ]
      },
      {
        heading: '4. Managing Your Cookie Preferences',
        paragraphs: [
          'You can choose "Accept All" or "Essential Only" on our Cookie Consent Banner at any time, or clear cookies/Local Storage through your browser settings. Note that clearing Strictly Necessary storage will sign you out of TalkDate.'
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
        heading: '1. Zero Tolerance for Racism & Hate Speech',
        paragraphs: [
          'TalkDate is a welcoming, inclusive 19+ community. Racial slurs, hate speech, xenophobia, antisemitism, Islamophobia, homophobia, transphobia, or attacks based on race, ethnicity, nationality, religion, disability, sex, or gender identity are strictly forbidden. Violations are automatically flagged by our AI filter, logged for Site Admin review, and result in account suspension and IP ban.'
        ]
      },
      {
        heading: '2. Respectful Conduct on Video Dating Events',
        paragraphs: [
          'Treat every video date with dignity and consent. Nudity, explicit sexual acts, inappropriate exposure, flashing, threats, weapons, or verbal abuse are strictly prohibited. Our AI Safety Monitor actively scans live events (2-strike auto-removal), and either participant can click "Flag to AI" at any moment to immediately terminate the session and alert Site Admins.'
        ]
      },
      {
        heading: '3. No Scams, External Payment Solicitation, or Doxxing',
        paragraphs: [
          'Do not ask members for money, gift cards, CashApp/Venmo transfers, cryptocurrency investments, or promote external commercial/adult platforms (e.g., OnlyFans, escorting). Never share another member’s phone number, home address, workplace, or legal name without explicit permission.'
        ]
      },
      {
        heading: '4. Reporting With Proof & Fair Appeals',
        paragraphs: [
          'If you experience any violation, report it immediately under "Help, FAQ & Support" with screenshots/proof or by attaching the 7-day Video Date ID, and track your live Complaint Status (Open → Under Review → Resolved). If you believe you were flagged or suspended unfairly, you may submit a Dispute / Appeal for human Site Admin review.'
        ]
      }
    ]
  }
};
