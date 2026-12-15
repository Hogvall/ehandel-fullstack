import { z } from 'zod';
import { fetchWithTimeout, ExternalServiceError } from '../utils/fetchWithTimeout.js';

const RESEND_URL = 'https://api.resend.com/emails';

const sendResponseSchema = z.object({
  id: z.string(),
});

export async function sendEmail({ to, subject, html, text, idempotencyKey }) {
  const response = await fetchWithTimeout('Resend', RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  const result = sendResponseSchema.safeParse(await response.json());
  if (!result.success) {
    throw new ExternalServiceError('Resend', 'Resend skickade ett oväntat svar.', { status: 502 });
  }

  return result.data.id;
}
