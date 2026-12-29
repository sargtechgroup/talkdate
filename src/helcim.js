import { apiRequest } from './api.js';

function closeHelcimModal() {
  try {
    if (typeof window.removeHelcimPayIframe === 'function') {
      window.removeHelcimPayIframe();
    } else {
      const iframe = document.getElementById('helcimPayIframe');
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
  } catch {
    // ignore cleanup error
  }
}

export async function openHelcimCheckout({ kind, itemId }) {
  const language = localStorage.getItem('talkdate_lang') || 'en';
  const init = await apiRequest('/api/billing/helcim/initialize', {
    method: 'POST',
    body: JSON.stringify({ kind, itemId, language })
  });

  if (init.mode !== 'helcim' || !init.checkoutToken) {
    return { handled: false, mode: init.mode || 'demo' };
  }

  if (typeof window.appendHelcimPayIframe !== 'function') {
    throw new Error('HelcimPay.js script did not load. Please refresh and try again.');
  }

  const checkoutToken = init.checkoutToken;
  const eventKey = `helcim-pay-js-${checkoutToken}`;

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      closeHelcimModal();
    };

    const onMessage = async (event) => {
      if (!event?.data || event.data.eventName !== eventKey) return;

      const status = String(event.data.eventStatus || '').toUpperCase();
      if (status === 'ABORTED' || status === 'HIDE') {
        cleanup();
        resolve({ handled: true, cancelled: true });
        return;
      }

      if (status === 'SUCCESS' || event.data.status === 200) {
        window.removeEventListener('message', onMessage);
        try {
          let payload = event.data.eventMessage ?? event.data.data ?? {};
          if (typeof payload === 'string') {
            try {
              payload = JSON.parse(payload);
            } catch {
              payload = {};
            }
          }
          const transactionData = payload.data || payload;
          const hash = payload.hash || event.data.hash || '';

          const verified = await apiRequest('/api/billing/helcim/verify', {
            method: 'POST',
            body: JSON.stringify({
              checkoutToken,
              transactionData,
              hash
            })
          });

          closeHelcimModal();
          resolve({
            handled: true,
            cancelled: false,
            user: verified.user,
            passCode: verified.passCode,
            transactionId: verified.transactionId
          });
        } catch (err) {
          closeHelcimModal();
          reject(err);
        }
      }
    };

    window.addEventListener('message', onMessage);
    try {
      window.appendHelcimPayIframe(checkoutToken);
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}
