import { z } from "zod";

/**
 * Normalizes obfuscated text (invisible unicode, leetspeak digits, punctuation)
 * so any short name, full name, typo, abbreviation, or URL/domain referring to
 * ITER / SOA (Institute of Technical Education and Research / Siksha 'O' Anusandhan)
 * is reliably blocked without falsely flagging unrelated colleges.
 */
function normalizeForCollegeCheck(raw: string): {
  spaced: string;
  dottedCollapsed: string;
  compact: string;
  leetSpaced: string;
  leetCompact: string;
} {
  // Remove zero-width / control characters
  const cleaned = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "")
    .toLowerCase();

  const spaced = cleaned
    .replace(/['’`.,\-_/\\|()[\]{}:;+]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Collapse dotted/hyphenated acronyms: "I.T.E.R." -> "iter", "S-O-A" -> "soa"
  const dottedCollapsed = cleaned
    .replace(/([a-z0-9])['’`.,\-_/\\]+(?=[a-z0-9])/g, "$1")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const compact = cleaned.replace(/[^a-z0-9]/g, "");

  // Convert common leetspeak substitutions (0->o, 1->i, 3->e, 4->a, 5->s, 7->t, @->a, $->s)
  const deLeet = (s: string) =>
    s
      .replace(/0/g, "o")
      .replace(/[1!|]/g, "i")
      .replace(/3/g, "e")
      .replace(/4|@/g, "a")
      .replace(/5|\$/g, "s")
      .replace(/7/g, "t");

  const leetSpaced = deLeet(dottedCollapsed);
  const leetCompact = deLeet(compact);

  return { spaced, dottedCollapsed, compact, leetSpaced, leetCompact };
}

export function isBlockedIterSoaCollege(rawName: string): boolean {
  if (!rawName) return false;

  const { spaced, dottedCollapsed, compact, leetSpaced, leetCompact } =
    normalizeForCollegeCheck(rawName);

  const wordPatterns: RegExp[] = [
    // Short names & acronyms
    /\biter\b/,
    /\bsoa\b/,
    /\bsoau\b/,
    /\bsoad\b/,
    /\bsoadu\b/,
    /\biterb\b/,
    /\biterbbsr\b/,
    /\bsoabbsr\b/,
    /\bitersoa\b/,
    /\bsoaiter\b/,
    /\bs\s+o\s+a\b/,
    /\bs\s+o\s+a\s+u\b/,
    /\bi\s+t\s+e\s+r\b/,
    // Siksha 'O' Anusandhan & common spelling variants
    /\bs[ih]?ksh?y?a\s*o?\s*anush?andh?an[a]?\b/,
    /\banush?andh?an\b/,
    /\bsiksha\s+univ(?:ersity)?\b/,
    /\bsoa\s*univ(?:ersity)?\b/,
    /\bsoa\s+deemed\b/,
    /\bims\s*(?:and\s*)?sum\b/,
    /\bsum\s+(?:hospital|bbsr|bhubaneswar|soa|ims)\b/,
    // Institute of Technical Education and Research & variants/abbreviations
    /\binst(?:itute)?\.?\s*(?:of\s+)?tech(?:nical)?\.?\s*(?:edu(?:cation)?\.?\s*(?:and|&)?\s*res(?:earch)?\.?)\b/,
    /\btech(?:nical)?\s+edu(?:cation)?\s+(?:and\s+)?res(?:earch)?\b/,
    // Domains / URLs pasted as college name
    /\biter\s+ac\s+in\b/,
    /\bsoa\s+ac\s+in\b/,
    /\bsoauniversity\b/,
    // Campus / nickname combos
    /\biter\s+(?:bhubaneswar|bbsr|jagamara|khandagiri|odisha|college)\b/,
    /\bsoa\s+(?:bhubaneswar|bbsr|jagamara|khandagiri|odisha|college|campus)\b/,
    /\b(?:jagamara|khandagiri)\s+(?:iter|soa)\b/,
    // Deemed university + faculty phrasing
    /\bsiksha\s*o?\s*anusandhan\s*deemed\b/,
    /\b(?:iter|soa)\s+deemed\b/,
  ];

  const targets = [spaced, dottedCollapsed, leetSpaced];
  for (const regex of wordPatterns) {
    if (targets.some((t) => regex.test(t))) {
      return true;
    }
  }

  const compactBlocked = [
    "sikshaoanusandhan",
    "shikshaoanusandhan",
    "sikshyaanusandhan",
    "sikshaanusandhan",
    "shikshaanusandhan",
    "anusandhan",
    "anushandhan",
    "instituteoftechnicaleducationandresearch",
    "instituteoftechnicaleducationresearch",
    "instoftechnicaleducationandresearch",
    "instoftechnicaleducationresearch",
    "instoftecheduandres",
    "technicaleducationandresearch",
    "soauniversity",
    "soadeemed",
    "soaacin",
    "iteracin",
    "iterbhubaneswar",
    "iterbbsr",
    "soabhubaneswar",
    "soabbsr",
    "itersoa",
    "soaiter",
    "imsandsum",
    "imssum",
    "soadu",
    "soau",
  ];

  return compactBlocked.some(
    (token) => compact.includes(token) || leetCompact.includes(token)
  );
}

export const ITER_BLOCKED_MESSAGE =
  "Registration is not permitted for students from ITER / SOA (Siksha 'O' Anusandhan / Institute of Technical Education and Research).";

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s()-]/g, "").trim();
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine(
    (val) => /^(?:[6-9]\d{9}|\+?[1-9]\d{7,14})$/.test(val),
    "Enter a valid 10-digit mobile number (or international number with country code)."
  );

export const registrationPayloadSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: phoneSchema,
  collegeName: z
    .string()
    .trim()
    .min(2, "College name is required.")
    .max(200)
    .refine((val) => !isBlockedIterSoaCollege(val), {
      message: ITER_BLOCKED_MESSAGE,
    }),
  enrollmentNo: z
    .string()
    .trim()
    .min(2, "Enrollment / Roll number is required.")
    .max(60),
  cityState: z.string().trim().max(120).optional().nullable(),

  // Uploaded Student ID Card references (stored in ImageKit, URL persisted in DB)
  idCardImagekitUrl: z
    .string()
    .trim()
    .url("Student ID card image URL is required."),
  idCardImagekitFileId: z.string().trim().optional().nullable(),

  // Step II checkbox
  feePaidConfirmed: z
    .boolean()
    .refine((val) => val === true, {
      message: "Please confirm that you have paid the registration fee.",
    }),

  // Step III payment proof & IDs (stored in ImageKit, URL persisted in DB)
  paymentProofImagekitUrl: z
    .string()
    .trim()
    .url("Payment proof screenshot URL is required."),
  paymentProofImagekitFileId: z.string().trim().optional().nullable(),
  utrId: z
    .string()
    .trim()
    .min(6, "Enter a valid UTR ID (at least 6 characters).")
    .max(64),
  transactionId: z
    .string()
    .trim()
    .min(6, "Enter a valid Transaction ID (at least 6 characters).")
    .max(80),
  paymentApp: z.string().trim().max(60).optional().nullable(),
  paymentDate: z.string().trim().max(40).optional().nullable(),
});

export const roleUpdateSchema = z.object({
  role: z.enum(["user", "registration-team"], {
    message:
      "Only 'user' and 'registration-team' roles can be updated from the portal. Admin role is managed directly in the database.",
  }),
});

export const reviewRegistrationSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
  reviewNote: z.string().trim().max(500).optional().nullable(),
});

export function sanitizeRedirectPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}
