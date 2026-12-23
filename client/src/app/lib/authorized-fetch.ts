import { authClient } from './auth-client';

export async function authorizedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error('Unable to create authentication token');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${data.token}`);

  return fetch(input, {
    ...init,
    credentials: init.credentials ?? 'include',
    headers,
  });
}
