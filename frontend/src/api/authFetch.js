import { supabase } from '../lib/supabaseClient';

/**
 * Wrapper around fetch that attaches the current Supabase session access token
 * as an Authorization: Bearer <token> header for authenticated admin API calls.
 */
export const authFetch = async (url, options = {}) => {
  const { data } = await supabase.auth.getSession();
  const accessToken = data?.session?.access_token;

  const headers = new Headers(options.headers || {});
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: options.credentials ?? 'include',
  });
};

export default authFetch;
