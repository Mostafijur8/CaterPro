import net from 'node:net';
import tls from 'node:tls';

const REQUEST_TIMEOUT_MS = 12_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  provider?: 'resend' | 'smtp';
  error?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

let warnedNotConfigured = false;

function stripCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClientUrl(): string {
  return (
    process.env.CLIENT_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');
}

function formatMoney(amount: number, currency = 'BDT'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency.toUpperCase() === 'BDT' ? `BDT ${formatted}` : `${currency.toUpperCase()} ${formatted}`;
}

function formatDate(value: Date | string | undefined | null, includeTime = true): string {
  if (!value) return 'N/A';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

function getSmtpConfig(): SmtpConfig | null {
  const user = (process.env.SMTP_USER ?? process.env.EMAIL_USER ?? '').trim();
  const pass = (process.env.SMTP_PASS ?? process.env.EMAIL_PASS ?? '').trim();

  if (!user || !pass) return null;

  const explicitHost = (process.env.SMTP_HOST ?? '').trim();
  const host = explicitHost || 'smtp.gmail.com';
  const parsedPort = Number(process.env.SMTP_PORT ?? '465');
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const secure =
    process.env.SMTP_SECURE !== undefined && process.env.SMTP_SECURE.trim() !== ''
      ? ['true', '1', 'yes'].includes(process.env.SMTP_SECURE.trim().toLowerCase())
      : port === 465;
  const from = stripCrlf(process.env.EMAIL_FROM?.trim() || `CaterPro <${user}>`);

  return { host, port, secure, user, pass, from };
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() || getSmtpConfig());
}

async function sendViaResend(message: EmailMessage): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { sent: false, skipped: true };

  const from = stripCrlf(process.env.EMAIL_FROM?.trim() || 'CaterPro <onboarding@resend.dev>');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorText = (await response.text().catch(() => '')).slice(0, 300);
      return {
        sent: false,
        provider: 'resend',
        error: `Resend HTTP ${response.status}: ${errorText || 'Failed to send email'}`,
      };
    }

    return { sent: true, provider: 'resend' };
  } catch (error) {
    return {
      sent: false,
      provider: 'resend',
      error: error instanceof Error ? error.message : 'Resend request failed',
    };
  }
}

function readSmtpResponse(socket: net.Socket | tls.TLSSocket): Promise<{ code: number; text: string }> {
  return new Promise((resolve, reject) => {
    let buffer = '';

    const cleanup = () => {
      socket.removeListener('data', onData);
      socket.removeListener('error', onError);
      socket.removeListener('timeout', onTimeout);
      socket.removeListener('close', onClose);
    };

    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };

    const onTimeout = () => {
      cleanup();
      reject(new Error('SMTP connection timed out'));
    };

    const onClose = () => {
      cleanup();
      reject(new Error('SMTP connection closed unexpectedly'));
    };

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      // Keep the last line only if incomplete.
      for (let i = 0; i < lines.length - 1; i += 1) {
        const line = lines[i];
        // Final SMTP response line has a space after the 3-digit status code.
        if (/^\d{3} /.test(line)) {
          cleanup();
          resolve({ code: Number(line.slice(0, 3)), text: buffer.trim() });
          return;
        }
      }
    };

    socket.on('data', onData);
    socket.once('error', onError);
    socket.once('timeout', onTimeout);
    socket.once('close', onClose);
  });
}

async function sendSmtpCommand(
  socket: net.Socket | tls.TLSSocket,
  command: string,
  expectedCodes: number[],
) {
  const responsePromise = readSmtpResponse(socket);
  socket.write(`${command}\r\n`);
  const response = await responsePromise;
  if (!expectedCodes.includes(response.code)) {
    throw new Error(`SMTP error (${response.code}): ${response.text.slice(0, 200)}`);
  }
  return response;
}

function buildMimeMessage(config: SmtpConfig, message: EmailMessage): string {
  const boundary = `caterpro_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const encodedSubject = `=?UTF-8?B?${Buffer.from(stripCrlf(message.subject), 'utf8').toString('base64')}?=`;

  const lines = [
    `From: ${stripCrlf(config.from)}`,
    `To: ${stripCrlf(message.to)}`,
    `Subject: ${encodedSubject}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@caterpro.local>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(message.text, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n'),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(message.html, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n'),
    '',
    `--${boundary}--`,
    '',
  ];

  // Dot-stuff lines beginning with "." per RFC 5321.
  return lines.map((line) => (line.startsWith('.') ? `.${line}` : line)).join('\r\n');
}

function extractAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return stripCrlf(match ? match[1] : value);
}

async function sendViaSmtp(message: EmailMessage): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  if (!config) return { sent: false, skipped: true };

  let socket: net.Socket | tls.TLSSocket | null = null;

  try {
    socket = config.secure
      ? tls.connect({
          host: config.host,
          port: config.port,
          servername: config.host,
        })
      : net.connect({ host: config.host, port: config.port });

    socket.setTimeout(REQUEST_TIMEOUT_MS);

    await readSmtpResponse(socket).then((greeting) => {
      if (greeting.code !== 220) {
        throw new Error(`Unexpected SMTP greeting (${greeting.code}): ${greeting.text}`);
      }
    });

    await sendSmtpCommand(socket, 'EHLO caterpro.local', [250]);

    if (!config.secure) {
      await sendSmtpCommand(socket, 'STARTTLS', [220]);
      socket = await new Promise<tls.TLSSocket>((resolve, reject) => {
        const tlsSocket = tls.connect({
          socket: socket as net.Socket,
          servername: config.host,
        });
        tlsSocket.setTimeout(REQUEST_TIMEOUT_MS);
        tlsSocket.once('secureConnect', () => resolve(tlsSocket));
        tlsSocket.once('error', reject);
      });
      await sendSmtpCommand(socket, 'EHLO caterpro.local', [250]);
    }

    await sendSmtpCommand(socket, 'AUTH LOGIN', [334]);
    await sendSmtpCommand(socket, Buffer.from(config.user, 'utf8').toString('base64'), [334]);
    await sendSmtpCommand(socket, Buffer.from(config.pass, 'utf8').toString('base64'), [235]);

    const envelopeFrom = extractAddress(config.from) || config.user;
    await sendSmtpCommand(socket, `MAIL FROM:<${envelopeFrom}>`, [250]);
    await sendSmtpCommand(socket, `RCPT TO:<${stripCrlf(message.to)}>`, [250, 251]);
    await sendSmtpCommand(socket, 'DATA', [354]);

    const mime = buildMimeMessage(config, message);
    const dataDone = readSmtpResponse(socket);
    socket.write(`${mime}\r\n.\r\n`);
    const dataResult = await dataDone;
    if (dataResult.code !== 250) {
      throw new Error(`SMTP DATA rejected (${dataResult.code}): ${dataResult.text}`);
    }

    socket.write('QUIT\r\n');
    return { sent: true, provider: 'smtp' };
  } catch (error) {
    return {
      sent: false,
      provider: 'smtp',
      error: error instanceof Error ? error.message : 'SMTP delivery failed',
    };
  } finally {
    socket?.destroy();
  }
}

export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  const recipient = stripCrlf(message.to);
  if (!EMAIL_PATTERN.test(recipient)) {
    return { sent: false, skipped: true, error: 'Invalid recipient email address' };
  }

  const normalized: EmailMessage = {
    ...message,
    to: recipient,
    subject: stripCrlf(message.subject),
  };

  if (process.env.RESEND_API_KEY?.trim()) {
    return sendViaResend(normalized);
  }

  if (getSmtpConfig()) {
    return sendViaSmtp(normalized);
  }

  if (!warnedNotConfigured) {
    warnedNotConfigured = true;
    console.warn(
      'Email notifications are skipped: configure RESEND_API_KEY (or SMTP_USER/SMTP_PASS) in server environment variables.',
    );
  }

  return { sent: false, skipped: true };
}

function renderEmailLayout(options: {
  eyebrow: string;
  heading: string;
  greeting: string;
  intro: string;
  rows: Array<{ label: string; value: string }>;
  highlight?: { label: string; value: string };
  note?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const rowsHtml = options.rows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:13px;width:42%;">${escapeHtml(row.label)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;color:#111827;font-size:13px;font-weight:600;">${escapeHtml(row.value)}</td>
        </tr>`,
    )
    .join('');

  const highlightHtml = options.highlight
    ? `
      <div style="margin:18px 0;padding:14px 16px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9a3412;">${escapeHtml(options.highlight.label)}</div>
        <div style="margin-top:4px;font-size:20px;font-weight:800;color:#ea580c;">${escapeHtml(options.highlight.value)}</div>
      </div>`
    : '';

  const noteHtml = options.note
    ? `<p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#4b5563;">${escapeHtml(options.note)}</p>`
    : '';

  const ctaHtml =
    options.ctaLabel && options.ctaUrl
      ? `
        <div style="margin-top:22px;">
          <a href="${escapeHtml(options.ctaUrl)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#ea580c;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">
            ${escapeHtml(options.ctaLabel)}
          </a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#fffbf7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1c1917;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background:#ea580c;padding:22px 28px;color:#ffffff;">
          <div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;">CaterPro</div>
          <div style="margin-top:4px;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#ffedd5;">${escapeHtml(options.eyebrow)}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:26px 28px;">
          <h1 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#111827;">${escapeHtml(options.heading)}</h1>
          <p style="margin:0 0 8px;font-size:14px;color:#374151;">${escapeHtml(options.greeting)}</p>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#4b5563;">${escapeHtml(options.intro)}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #e5e7eb;border-radius:12px;border-collapse:collapse;overflow:hidden;">
            ${rowsHtml}
          </table>
          ${highlightHtml}
          ${noteHtml}
          ${ctaHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;background:#fafaf9;border-top:1px solid #f3f4f6;font-size:12px;color:#78716c;">
          This is an automated notification from CaterPro — Catering Service Management Platform.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function logSendResult(context: string, to: string, result: EmailSendResult) {
  if (result.skipped) return;
  if (!result.sent) {
    console.error(`[Email] Failed to send ${context} to ${to}:`, result.error);
  }
}

export interface BookingEmailPayload {
  bookingId: string;
  packageName: string;
  eventType: string;
  eventDate: Date | string;
  eventLocation: string;
  guestCount: number;
  pricePerPerson: number;
  totalAmount: number;
  specialRequirements?: string;
  customer?: { name?: string; email?: string } | null;
  manager?: { name?: string; email?: string; businessName?: string } | null;
}

export interface PaymentEmailPayload {
  bookingId: string;
  packageName: string;
  eventDate?: Date | string;
  transactionId: string;
  gatewayTransactionId?: string;
  amount: number;
  currency?: string;
  paidAt?: Date | string | null;
  customer?: { name?: string; email?: string } | null;
  manager?: { name?: string; email?: string } | null;
}

export async function notifyBookingSubmitted(payload: BookingEmailPayload): Promise<void> {
  const clientUrl = getClientUrl();
  const shortId = payload.bookingId.slice(-8).toUpperCase();
  const bookingUrl = `${clientUrl}/dashboard/customer/bookings/${payload.bookingId}`;
  const managerUrl = `${clientUrl}/dashboard/manager/bookings`;
  const formattedDate = formatDate(payload.eventDate);
  const formattedTotal = formatMoney(payload.totalAmount);

  const tasks: Promise<void>[] = [];

  if (payload.customer?.email) {
    const recipient = payload.customer.email;
    const customerRows = [
      { label: 'Booking ID', value: `#${shortId}` },
      { label: 'Package', value: payload.packageName },
      { label: 'Event Type', value: payload.eventType },
      { label: 'Event Date', value: formattedDate },
      { label: 'Location', value: payload.eventLocation },
      { label: 'Guests', value: String(payload.guestCount) },
      { label: 'Status', value: 'Pending Approval' },
    ];
    tasks.push(
      sendEmail({
        to: recipient,
        subject: `Booking Request Received (#${shortId}) - CaterPro`,
        html: renderEmailLayout({
          eyebrow: 'Booking Request Submitted',
          heading: 'We received your catering request',
          greeting: `Hello ${payload.customer.name || 'Customer'},`,
          intro:
            'Thank you for booking with CaterPro. Your request has been sent to the catering manager for review.',
          rows: customerRows,
          highlight: { label: 'Estimated Total', value: formattedTotal },
          note: 'No payment is required yet. Once the manager approves your booking, you will receive your confirmed quotation.',
          ctaLabel: 'View Booking Details',
          ctaUrl: bookingUrl,
        }),
        text: `Hello ${payload.customer.name || 'Customer'}, your booking request (#${shortId}) for ${payload.packageName} on ${formattedDate} (${payload.guestCount} guests, ${formattedTotal}) has been received and is pending approval. View details: ${bookingUrl}`,
      }).then((res) => logSendResult('booking_submitted_customer', recipient, res)),
    );
  }

  if (payload.manager?.email) {
    const recipient = payload.manager.email;
    const managerRows = [
      { label: 'Booking ID', value: `#${shortId}` },
      { label: 'Customer', value: payload.customer?.name || 'Customer' },
      { label: 'Customer Email', value: payload.customer?.email || 'N/A' },
      { label: 'Package', value: payload.packageName },
      { label: 'Event Type', value: payload.eventType },
      { label: 'Event Date', value: formattedDate },
      { label: 'Location', value: payload.eventLocation },
      { label: 'Guests', value: String(payload.guestCount) },
    ];
    tasks.push(
      sendEmail({
        to: recipient,
        subject: `New Booking Request (#${shortId}) - CaterPro`,
        html: renderEmailLayout({
          eyebrow: 'New Booking Request',
          heading: 'You have a new catering request',
          greeting: `Hello ${payload.manager.name || 'Manager'},`,
          intro:
            'A customer has submitted a new booking request for your catering package. Please review and respond in your dashboard.',
          rows: managerRows,
          highlight: { label: 'Booking Total', value: formattedTotal },
          note: payload.specialRequirements
            ? `Special requirements: ${payload.specialRequirements}`
            : 'Please accept or reject this request based on your availability.',
          ctaLabel: 'Review Request',
          ctaUrl: managerUrl,
        }),
        text: `Hello ${payload.manager.name || 'Manager'}, you have a new booking request (#${shortId}) from ${payload.customer?.name || 'Customer'} for ${payload.packageName} on ${formattedDate} (${payload.guestCount} guests, ${formattedTotal}). Review: ${managerUrl}`,
      }).then((res) => logSendResult('booking_submitted_manager', recipient, res)),
    );
  }

  await Promise.allSettled(tasks);
}

export async function notifyQuotationReceived(payload: BookingEmailPayload): Promise<void> {
  if (!payload.customer?.email) return;

  const clientUrl = getClientUrl();
  const shortId = payload.bookingId.slice(-8).toUpperCase();
  const bookingUrl = `${clientUrl}/dashboard/customer/bookings/${payload.bookingId}`;
  const formattedDate = formatDate(payload.eventDate);
  const formattedTotal = formatMoney(payload.totalAmount);
  const recipient = payload.customer.email;

  const result = await sendEmail({
    to: recipient,
    subject: `Approved Quotation Ready (#${shortId}) - CaterPro`,
    html: renderEmailLayout({
      eyebrow: 'Quotation Approved',
      heading: 'Your catering quotation is ready',
      greeting: `Hello ${payload.customer.name || 'Customer'},`,
      intro:
        'Great news! The catering manager has approved your booking request. You can now review your quotation and download it as a PDF from your booking page.',
      rows: [
        { label: 'Quotation Ref', value: `QT-${shortId}` },
        { label: 'Package', value: payload.packageName },
        { label: 'Provider', value: payload.manager?.businessName || payload.manager?.name || 'CaterPro Partner' },
        { label: 'Event Date', value: formattedDate },
        { label: 'Location', value: payload.eventLocation },
        { label: 'Price per Person', value: formatMoney(payload.pricePerPerson) },
        { label: 'Guest Count', value: String(payload.guestCount) },
        { label: 'Status', value: 'Confirmed' },
      ],
      highlight: { label: 'Approved Total Amount', value: formattedTotal },
      note: 'You can download the official PDF quotation anytime from your booking details page.',
      ctaLabel: 'View & Download Quotation',
      ctaUrl: bookingUrl,
    }),
    text: `Hello ${payload.customer.name || 'Customer'}, your catering quotation (QT-${shortId}) for ${payload.packageName} on ${formattedDate} has been approved! Total amount: ${formattedTotal} (${formatMoney(payload.pricePerPerson)} x ${payload.guestCount} guests). View & download PDF: ${bookingUrl}`,
  });

  logSendResult('quotation_received', recipient, result);
}

export async function notifyPaymentCompleted(payload: PaymentEmailPayload): Promise<void> {
  const clientUrl = getClientUrl();
  const shortId = payload.bookingId.slice(-8).toUpperCase();
  const bookingUrl = `${clientUrl}/dashboard/customer/bookings/${payload.bookingId}`;
  const managerPaymentsUrl = `${clientUrl}/dashboard/manager/payments`;
  const formattedAmount = formatMoney(payload.amount, payload.currency);
  const paidDate = formatDate(payload.paidAt ?? new Date());

  const tasks: Promise<void>[] = [];

  if (payload.customer?.email) {
    const recipient = payload.customer.email;
    const rows = [
      { label: 'Booking ID', value: `#${shortId}` },
      { label: 'Package', value: payload.packageName },
      { label: 'Transaction ID', value: payload.transactionId },
      ...(payload.gatewayTransactionId
        ? [{ label: 'Gateway Ref', value: payload.gatewayTransactionId }]
        : []),
      { label: 'Paid On', value: paidDate },
      { label: 'Status', value: 'Paid (Verified)' },
    ];
    tasks.push(
      sendEmail({
        to: recipient,
        subject: `Payment Receipt (#${shortId}) - CaterPro`,
        html: renderEmailLayout({
          eyebrow: 'Payment Completed',
          heading: 'Thank you! Your payment is confirmed',
          greeting: `Hello ${payload.customer.name || 'Customer'},`,
          intro:
            'Your payment has been verified by SSLCommerz and your booking is now marked as Paid.',
          rows,
          highlight: { label: 'Amount Paid', value: formattedAmount },
          note: 'You can view your payment history and booking receipt anytime in your CaterPro dashboard.',
          ctaLabel: 'View Booking Receipt',
          ctaUrl: bookingUrl,
        }),
        text: `Hello ${payload.customer.name || 'Customer'}, your payment of ${formattedAmount} for booking #${shortId} (${payload.packageName}) has been verified and confirmed. Transaction ID: ${payload.transactionId}. Receipt: ${bookingUrl}`,
      }).then((res) => logSendResult('payment_completed_customer', recipient, res)),
    );
  }

  if (payload.manager?.email) {
    const recipient = payload.manager.email;
    const rows = [
      { label: 'Booking ID', value: `#${shortId}` },
      { label: 'Customer', value: payload.customer?.name || 'Customer' },
      { label: 'Package', value: payload.packageName },
      { label: 'Transaction ID', value: payload.transactionId },
      { label: 'Paid On', value: paidDate },
    ];
    tasks.push(
      sendEmail({
        to: recipient,
        subject: `Payment Received (#${shortId}) - CaterPro`,
        html: renderEmailLayout({
          eyebrow: 'Payment Received',
          heading: 'A booking payment has been completed',
          greeting: `Hello ${payload.manager.name || 'Manager'},`,
          intro:
            'SSLCommerz has verified a customer payment for one of your catering bookings.',
          rows,
          highlight: { label: 'Amount Received', value: formattedAmount },
          ctaLabel: 'View Payments',
          ctaUrl: managerPaymentsUrl,
        }),
        text: `Hello ${payload.manager.name || 'Manager'}, payment of ${formattedAmount} has been verified for booking #${shortId} (${payload.packageName}). Transaction ID: ${payload.transactionId}. View payments: ${managerPaymentsUrl}`,
      }).then((res) => logSendResult('payment_completed_manager', recipient, res)),
    );
  }

  await Promise.allSettled(tasks);
}
