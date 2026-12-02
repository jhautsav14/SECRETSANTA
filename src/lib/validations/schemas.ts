import { z } from "zod";

export const createEventSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Event name must be at least 3 characters")
    .max(80, "Event name is too long"),
  organiserName: z
    .string()
    .trim()
    .min(2, "Organiser name must be at least 2 characters")
    .max(60, "Organiser name is too long"),
  eventDate: z.string().min(1, "Please pick an exchange date"),
  participationDeadline: z.string().optional().nullable(),
  giftBudget: z.coerce
    .number()
    .int("Budget must be a whole number")
    .min(1, "Budget must be at least 1")
    .max(100000, "Budget seems too high")
    .default(500),
  currency: z.enum(["₹", "$", "€", "£"]).default("₹"),
  maxParticipants: z.coerce
    .number()
    .int()
    .min(3, "Need at least 3 participants for Secret Santa")
    .max(100, "Maximum 100 participants"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be under 500 characters")
    .optional()
    .default(""),
  allowWishlist: z.boolean().default(true),
  requireJoinCode: z.boolean().default(false),
  joinCode: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => val === "" || /^\d{4}$/.test(val),
      "Join code must be exactly 4 digits"
    ),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update"
);

export const joinEventSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters)")
    .max(60, "Name is too long"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
  giftPreferences: z
    .string()
    .trim()
    .max(300, "Gift preferences must be under 300 characters")
    .optional()
    .default(""),
  avatar: z
    .string()
    .trim()
    .refine(
      (val) =>
        /^avatar-(0[1-9]|[1-5][0-9]|60)$/.test(val) ||
        ["santa", "reindeer", "snowman", "gingerbread", "elf", "penguin"].includes(
          val
        ),
      "Choose a valid avatar"
    )
    .default("avatar-03"),
  joinCode: z
    .string()
    .trim()
    .optional()
    .default(""),
});

export const exclusionSchema = z
  .object({
    participantId: z.string().min(1, "Select first participant"),
    excludedParticipantId: z.string().min(1, "Select excluded participant"),
  })
  .refine((data) => data.participantId !== data.excludedParticipantId, {
    message: "A participant cannot exclude themselves",
    path: ["excludedParticipantId"],
  });

export const revealCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val ? val.replace(/\D/g, "") : undefined)),
  eventSlug: z.string().trim().optional(),
  accessToken: z.string().trim().optional(),
});

export const wishlistItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Gift idea title must be at least 2 characters")
    .max(100, "Title is too long"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be under 300 characters")
    .optional()
    .default(""),
  productUrl: z
    .string()
    .trim()
    .url("Please enter a valid URL starting with https://")
    .optional()
    .or(z.literal("")),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type JoinEventInput = z.infer<typeof joinEventSchema>;
export type ExclusionInput = z.infer<typeof exclusionSchema>;
export type RevealCodeInput = z.infer<typeof revealCodeSchema>;
export type WishlistItemInput = z.infer<typeof wishlistItemSchema>;
