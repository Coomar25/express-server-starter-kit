import type { AuthUser } from "./auth.js";

// Adds custom properties to Express's Request type, project-wide.
declare global {
  namespace Express {
    interface Request {
      /** Set by the requireAuth middleware. */
      user?: AuthUser;
    }
  }
}

export {};
