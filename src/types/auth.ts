/** The authenticated user attached to `req.user` by the requireAuth middleware. */
export interface AuthUser {
  id: string;
  roles: string[];
}
