import { inferAdditionalFields, jwtClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import type { AppAuth } from './auth';

// Keep auth requests on the current origin (relative /api/auth). Baking in a
// fixed absolute URL breaks local development, preview deployments, and any
// alternate domain because the browser request becomes cross-origin.
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<AppAuth>(), jwtClient()],
});
