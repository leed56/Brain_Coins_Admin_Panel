import { supabaseAdmin } from '../config/supabaseClient.js';

/**
 * Factory to create requireAdmin middleware (accepts custom client for testing).
 */
export const createRequireAdmin = (client = supabaseAdmin) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers?.authorization || req.headers?.Authorization;

      if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      const { data, error } = await client.auth.getUser(token);
      if (error || !data?.user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid or expired authentication token'
        });
      }

      const user = data.user;
      let isAdmin = user.app_metadata?.role === 'admin';

      if (!isAdmin) {
        const { data: profile, error: profileError } = await client
          .from('profiles')
          .select('is_admin, role')
          .eq('id', user.id)
          .maybeSingle();

        if (!profileError && profile) {
          isAdmin = profile.is_admin === true || profile.role === 'admin';
        }
      }

      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
      }

      req.user = user;
      return next();
    } catch (err) {
      console.error('[Auth Middleware] requireAdmin error:', err);
      return res.status(500).json({
        success: false,
        error: 'Authentication verification failed'
      });
    }
  };
};

export const requireAdmin = createRequireAdmin(supabaseAdmin);
export default requireAdmin;
