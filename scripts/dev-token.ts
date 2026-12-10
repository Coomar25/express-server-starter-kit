/**
 * Prints a signed JWT for local testing of protected routes.
 *
 *   npm run token:dev                     # user "dev-user", no roles
 *   npm run token:dev -- alice admin      # user "alice" with role "admin"
 *
 * Then: curl -H "Authorization: Bearer <token>" localhost:3000/api/v1/auth/me
 */
import { env } from "#config/env.js";
import { signToken } from "#middlewares/auth.js";

if (env.NODE_ENV === "production") {
  console.error("Refusing to mint dev tokens with NODE_ENV=production");
  process.exit(1);
}
if (!env.JWT_SECRET) {
  console.error("JWT_SECRET is not set in .env (needs at least 32 characters)");
  process.exit(1);
}

const [userId = "dev-user", ...roles] = process.argv.slice(2);
console.log(signToken({ id: userId, roles }, env.JWT_SECRET));
