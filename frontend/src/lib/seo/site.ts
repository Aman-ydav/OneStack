/** Site-wide SEO constants. Set NEXT_PUBLIC_SITE_URL to the real domain before deploying. */
export const SITE_NAME = "OneStack";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_TAGLINE = "Free online PDF, image and QR tools. No sign-up.";
export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const GITHUB_URL = "https://github.com/Aman-ydav";
export const LINKEDIN_URL = "https://www.linkedin.com/in/aman--yadv/";
