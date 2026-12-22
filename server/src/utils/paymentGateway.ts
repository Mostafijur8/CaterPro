import crypto from 'node:crypto';

export function getGatewaySecret() {
  const secret = process.env.PAYMENT_GATEWAY_SECRET || process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error('PAYMENT_GATEWAY_SECRET is missing in environment variables');
  }

  return secret;
}

export function signGatewayPayload(payload: string) {
  return crypto.createHmac('sha256', getGatewaySecret()).update(payload).digest('hex');
}

export function verifyGatewaySignature(payload: string, signature: string) {
  const expected = signGatewayPayload(payload);
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const signatureBuffer = Buffer.from(signature.toLowerCase(), 'utf8');

  if (expectedBuffer.length !== signatureBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

export function verifyGatewaySignatureBuffer(rawBodyBuffer: Buffer, signature: string) {
  const expected = crypto.createHmac('sha256', getGatewaySecret()).update(rawBodyBuffer).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const signatureBuffer = Buffer.from(signature.toLowerCase(), 'utf8');

  if (expectedBuffer.length !== signatureBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}
