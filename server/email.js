// Transactional email sender for TalkDate (Sarg Tech Group)
// Uses Resend API when RESEND_API_KEY is configured in Azure App Settings;
// falls back cleanly to dev/preview mode when no API key is set.

export async function sendTransactionalEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'TalkDate <noreply@sargtechgroup.com>';

  if (!apiKey) {
    console.log(`[Email Preview] To: ${to} | Subject: ${subject}`);
    return { delivered: false, previewMode: true };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [to], subject, html })
    });
    if (!res.ok) {
      const text = await res.text();
      console.error('Resend email error:', text);
      return { delivered: false, previewMode: false };
    }
    return { delivered: true, previewMode: false };
  } catch (err) {
    console.error('Email send error:', err.message);
    return { delivered: false, previewMode: false };
  }
}
