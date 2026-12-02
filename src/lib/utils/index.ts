export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "secret-santa-event";
}

export function formatBudget(amount: number, currency = "₹"): string {
  return `${currency}${amount}`;
}

export function formatDateShort(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTimeShort(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export interface AvatarOption {
  id: string;
  label: string;
  src: string;
}

const AVATAR_LABELS = [
  "Festive Boy",
  "Cozy Girl",
  "Jolly Santa",
  "Rudolph",
  "Top Hat Snowman",
  "Holiday Penguin",
  "Polar Bear",
  "Winter Fox",
  "Antler Girl",
  "Cool Santa",
  "Cheerful Elf",
  "Earmuffs Girl",
  "Glasses Boy",
  "Snow Kitty",
  "Golden Pup",
  "Santa Penguin",
  "Gingerbread",
  "Happy Boy",
  "Beanie Girl",
  "Reindeer Pal",
  "Star Glasses",
  "Bearded Santa",
  "Holly Crown",
  "Winking Boy",
  "Fluffy Puppy",
  "Santa Panda",
  "Snow Bunny",
  "Wise Owl",
  "Headphones Boy",
  "Fairy Lights",
  "Green Hat Boy",
  "Gift Girl",
  "Teddy Bear",
  "Shades Boy",
  "Red Earmuffs",
  "Cozy Raccoon",
  "Crown Elf",
  "Classic Snowman",
  "Smiling Girl",
  "Scarf Polar Bear",
  "Curly Boy",
  "Cheering Girl",
  "Cool Reindeer",
  "Fur Hood Girl",
  "Round Glasses",
  "Tree Crown",
  "Music Boy",
  "Husky Pup",
  "Pink Beanie",
  "Laughing Elf",
  "Mistletoe Girl",
  "Beanie Penguin",
  "Grinning Boy",
  "Star Shades",
  "Cozy Boy",
  "Hot Cocoa Girl",
  "Cookie Pal",
  "Reindeer Boy",
  "Goggles Snowman",
  "Berry Hat Girl",
];

export const AVATAR_OPTIONS: AvatarOption[] = AVATAR_LABELS.map(
  (label, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    return {
      id: `avatar-${num}`,
      label,
      src: `/avatars/avatar-${num}.png`,
    };
  }
);

const LEGACY_AVATAR_MAP: Record<string, string> = {
  santa: "avatar-03",
  reindeer: "avatar-04",
  snowman: "avatar-05",
  penguin: "avatar-06",
  elf: "avatar-11",
  gingerbread: "avatar-17",
};

export function getAvatarOption(avatarId?: string | null): AvatarOption {
  const mappedId = avatarId ? LEGACY_AVATAR_MAP[avatarId] ?? avatarId : "avatar-03";
  return (
    AVATAR_OPTIONS.find((item) => item.id === mappedId) ?? AVATAR_OPTIONS[2]
  );
}

export function getRandomAvatarId(excludeId?: string): string {
  const pool = AVATAR_OPTIONS.filter((a) => a.id !== excludeId);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return pick?.id ?? "avatar-03";
}
