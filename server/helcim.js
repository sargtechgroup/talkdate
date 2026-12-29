import crypto from 'crypto';

export function isHelcimEnabled() {
  return Boolean(process.env.HELCIM_API_TOKEN);
}

export async function initializeHelcimCheckout({ amountCad, comment = 'TalkDate Purchase', language = 'en' }) {
  const apiToken = process.env.HELCIM_API_TOKEN;
  if (!apiToken) {
    throw new Error('HELCIM_API_TOKEN is not configured.');
  }

  const res = await fetch('https://api.helcim.com/v2/helcim-pay/initialize', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-token': apiToken
    },
    body: JSON.stringify({
      paymentType: 'purchase',
      amount: Number(Number(amountCad).toFixed(2)),
      currency: 'CAD',
      comment: String(comment || 'TalkDate Purchase').slice(0, 120),
      language: language === 'fr' ? 'fr' : 'en'
    })
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.checkoutToken || !json.secretToken) {
    const errMsg = json.errors?.[0] || json.error || `Helcim initialization failed (HTTP ${res.status}).`;
    throw new Error(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg));
  }

  return {
    checkoutToken: json.checkoutToken,
    secretToken: json.secretToken
  };
}

function safeEqualHex(a, b) {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a.toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyHelcimHash(transactionData, receivedHash, secretToken) {
  if (!transactionData || !receivedHash || !secretToken) return false;
  try {
    const serialized = JSON.stringify(transactionData);
    const hashDataFirst = crypto
      .createHash('sha256')
      .update(serialized + secretToken)
      .digest('hex');
    if (safeEqualHex(hashDataFirst, receivedHash)) return true;

    const hashSecretFirst = crypto
      .createHash('sha256')
      .update(secretToken + serialized)
      .digest('hex');
    return safeEqualHex(hashSecretFirst, receivedHash);
  } catch {
    return false;
  }
}

export async function verifyHelcimTransactionApi(transactionId) {
  const apiToken = process.env.HELCIM_API_TOKEN;
  if (!apiToken || !transactionId) {
    return { verified: false, amount: 0, transaction: null };
  }

  try {
    const res = await fetch(
      `https://api.helcim.com/v2/card-transactions/${encodeURIComponent(String(transactionId))}`,
      {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'api-token': apiToken
        }
      }
    );
    const data = await res.json().catch(() => ({}));
    const status = String(data.status || '').toUpperCase();
    return {
      verified: Boolean(res.ok && status === 'APPROVED'),
      amount: Number(data.amount || 0),
      transaction: data
    };
  } catch {
    return { verified: false, amount: 0, transaction: null };
  }
}
