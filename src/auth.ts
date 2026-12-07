import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

function matchesConfiguredSecret(candidate: string, configured: string) {
  const candidateHash = createHash("sha256").update(candidate).digest();
  const configuredHash = createHash("sha256").update(configured).digest();
  return timingSafeEqual(candidateHash, configuredHash);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const configuredUsername = process.env.ADMIN_USERNAME?.trim();
        const configuredPassword = process.env.ADMIN_PASSWORD;
        if (!configuredUsername || !configuredPassword) {
          throw new Error(
            "Configure ADMIN_USERNAME and ADMIN_PASSWORD to enable login."
          );
        }

        const username =
          typeof credentials?.username === "string"
            ? credentials.username.trim()
            : "";
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";
        if (username.length > 128 || password.length > 1024) return null;
        const usernameMatches = matchesConfiguredSecret(
          username.toLowerCase(),
          configuredUsername.toLowerCase()
        );
        const passwordMatches = matchesConfiguredSecret(
          password,
          configuredPassword
        );

        if (!usernameMatches || !passwordMatches) return null;
        return { id: "boutique-owner", name: "Boutique Owner" };
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login/error",
  },
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
});
