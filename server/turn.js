// Production WebRTC ICE/TURN Server Provider
// Supports Metered.ca (METERED_DOMAIN + METERED_API_KEY), Twilio NTS (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN),
// or custom TURN_URL / TURN_USERNAME / TURN_CREDENTIAL env vars in Azure Portal.

const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  {
    urls: [
      'turn:openrelay.metered.ca:80',
      'turn:openrelay.metered.ca:443',
      'turn:openrelay.metered.ca:443?transport=tcp'
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject'
  }
];

export async function getIceServers() {
  // 1. Custom static TURN credentials (e.g. Coturn / Xirsys / Azure VM TURN)
  if (process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    return {
      provider: 'custom-turn',
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        {
          urls: process.env.TURN_URL.split(',').map((u) => u.trim()),
          username: process.env.TURN_USERNAME,
          credential: process.env.TURN_CREDENTIAL
        }
      ]
    };
  }

  // 2. Metered.ca Production TURN API
  if (process.env.METERED_DOMAIN && process.env.METERED_API_KEY) {
    try {
      const url = `https://${process.env.METERED_DOMAIN}/api/v1/turn/credentials?apiKey=${process.env.METERED_API_KEY}`;
      const res = await fetch(url);
      if (res.ok) {
        const servers = await res.json();
        if (Array.isArray(servers) && servers.length > 0) {
          return { provider: 'metered-turn', iceServers: servers };
        }
      }
    } catch (err) {
      console.error('Metered TURN fetch failed:', err.message);
    }
  }

  // 3. Twilio Network Traversal Service (NTS)
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const auth = Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString('base64');
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Tokens.json`,
        {
          method: 'POST',
          headers: { Authorization: `Basic ${auth}` }
        }
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.ice_servers) && json.ice_servers.length > 0) {
          return { provider: 'twilio-turn', iceServers: json.ice_servers };
        }
      }
    } catch (err) {
      console.error('Twilio TURN fetch failed:', err.message);
    }
  }

  return { provider: 'public-stun-turn', iceServers: DEFAULT_ICE_SERVERS };
}
