import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function getAppSecret(): string {
  return process.env.APP_SECRET || "secret-santa-local-dev-hmac-secret";
}

function hashSecret(value: string): string {
  return crypto
    .createHmac("sha256", getAppSecret())
    .update(value)
    .digest("hex");
}

async function main() {
  console.log("Seeding Secret Santa local SQLite database...");

  // Clean existing seed & audit slugs so `npx prisma db seed` is idempotent
  await prisma.event.deleteMany({
    where: {
      OR: [
        {
          slug: {
            in: ["office-secret-santa-2026", "cozy-family-exchange-2026"],
          },
        },
        { slug: { startsWith: "audit-santa-" } },
      ],
    },
  });

  // 1. Open event ready to test joining, exclusions, and drawing
  const openOrgToken = "demo-organiser-office-2026";
  const openEvent = await prisma.event.create({
    data: {
      name: "Office Secret Santa 2026",
      slug: "office-secret-santa-2026",
      description:
        "Annual holiday exchange in the lounge with hot cocoa and cookies!",
      eventDate: new Date("2026-12-22T17:00:00.000Z"),
      participationDeadline: new Date("2026-12-18T23:59:59.000Z"),
      giftBudget: 30,
      currency: "$",
      maxParticipants: 15,
      organiserName: "Clara Bennett",
      organiserTokenHash: hashSecret(`organiser:${openOrgToken}`),
      status: "OPEN",
      allowWishlist: true,
    },
  });

  const officeGuests = [
    {
      name: "Clara Bennett",
      avatar: "santa",
      email: "clara@example.com",
      giftPreferences: "Artisan tea, scented candles, cozy socks",
      token: "pass-office-clara-2026",
      wishes: [
        {
          title: "Ceramic Matcha Bowl Set",
          description: "Pastel green or cream glaze",
          productUrl: "https://example.com/matcha-set",
          priority: "HIGH",
        },
        {
          title: "Vanilla Cedar Soy Candle",
          description: "Glass jar preferred",
          priority: "MEDIUM",
        },
      ],
    },
    {
      name: "Leo Martinez",
      avatar: "reindeer",
      email: "leo@example.com",
      giftPreferences: "Pour-over coffee gear and sci-fi paperbacks",
      token: "pass-office-leo-2026",
      wishes: [
        {
          title: "Specialty Single-Origin Coffee Beans",
          description: "Whole bean, light-medium roast",
          priority: "HIGH",
        },
      ],
    },
    {
      name: "Maya Lin",
      avatar: "penguin",
      email: "maya@example.com",
      giftPreferences: "Stationery, pastel desk accessories, dark chocolate",
      token: "pass-office-maya-2026",
      wishes: [
        {
          title: "Fountain Pen Ink Trio",
          description: "Muted teal or coral shades",
          priority: "HIGH",
        },
      ],
    },
    {
      name: "Noah Patel",
      avatar: "elf",
      email: "noah@example.com",
      giftPreferences: "Board games, spicy snacks, wool beanie",
      token: "pass-office-noah-2026",
      wishes: [],
    },
  ];

  const createdOfficeParticipants = [];
  for (const g of officeGuests) {
    const p = await prisma.participant.create({
      data: {
        eventId: openEvent.id,
        name: g.name,
        email: g.email,
        avatar: g.avatar,
        giftPreferences: g.giftPreferences,
        accessTokenHash: hashSecret(`participant:${g.token}`),
      },
    });
    createdOfficeParticipants.push(p);
    for (const w of g.wishes) {
      await prisma.wishlistItem.create({
        data: {
          participantId: p.id,
          title: w.title,
          description: w.description,
          productUrl: w.productUrl ?? null,
          priority: w.priority,
        },
      });
    }
  }

  // Sample exclusion between Clara and Leo
  await prisma.exclusion.create({
    data: {
      eventId: openEvent.id,
      participantId: createdOfficeParticipants[0].id,
      excludedParticipantId: createdOfficeParticipants[1].id,
    },
  });

  // 2. Already-drawn event ready to test 6-character reveal codes!
  const drawnOrgToken = "demo-organiser-family-2026";
  const drawnEvent = await prisma.event.create({
    data: {
      name: "Cozy Family Exchange 2026",
      slug: "cozy-family-exchange-2026",
      description: "Christmas Eve gift swap by the fireplace.",
      eventDate: new Date("2026-12-24T19:00:00.000Z"),
      giftBudget: 40,
      currency: "$",
      maxParticipants: 10,
      organiserName: "Hannah Brooks",
      organiserTokenHash: hashSecret(`organiser:${drawnOrgToken}`),
      status: "DRAWN",
      allowWishlist: true,
    },
  });

  const familyGuests = [
    {
      name: "Hannah Brooks",
      avatar: "gingerbread",
      token: "pass-family-hannah-2026",
      revealCode: "2026",
      giftPreferences: "Baking tools & linen aprons",
      wish: "Olive Wood Rolling Pin",
    },
    {
      name: "Oliver Brooks",
      avatar: "snowman",
      token: "pass-family-oliver-2026",
      revealCode: "8842",
      giftPreferences: "Warm scarves & acoustic vinyl",
      wish: "Merino Wool Scarf (Navy)",
    },
    {
      name: "Sophie Brooks",
      avatar: "santa",
      token: "pass-family-sophie-2026",
      revealCode: "4219",
      giftPreferences: "Watercolor sketchbooks & herbal tea",
      wish: "Cold-Press Watercolor Pad",
    },
    {
      name: "Lucas Brooks",
      avatar: "reindeer",
      token: "pass-family-lucas-2026",
      revealCode: "5591",
      giftPreferences: "Board games & spiced hot chocolate",
      wish: "Travel Chess Set",
    },
  ];

  const createdFamily = [];
  for (const g of familyGuests) {
    const p = await prisma.participant.create({
      data: {
        eventId: drawnEvent.id,
        name: g.name,
        avatar: g.avatar,
        giftPreferences: g.giftPreferences,
        accessTokenHash: hashSecret(`participant:${g.token}`),
      },
    });
    createdFamily.push({ ...p, revealCode: g.revealCode });

    await prisma.wishlistItem.create({
      data: {
        participantId: p.id,
        title: g.wish,
        description: "Sample wishlist gift idea",
        priority: "HIGH",
      },
    });
  }

  // Ring assignment: 0 -> 1 -> 2 -> 0
  for (let i = 0; i < createdFamily.length; i++) {
    const giver = createdFamily[i];
    const receiver = createdFamily[(i + 1) % createdFamily.length];
    await prisma.assignment.create({
      data: {
        eventId: drawnEvent.id,
        giverId: giver.id,
        receiverId: receiver.id,
        revealCodeHash: hashSecret(`reveal:${giver.revealCode}`),
      },
    });
  }

  console.log("\nSeed complete!");
  console.log("--------------------------------------------------");
  console.log("1) Open Event:  /event/office-secret-santa-2026");
  console.log("   Organiser Token:", openOrgToken);
  console.log("   Join Link:   /join/office-secret-santa-2026");
  console.log("2) Drawn Event: /event/cozy-family-exchange-2026");
  console.log("   Test Reveal Pass (Hannah):", "pass-family-hannah-2026");
  console.log("   Test Reveal Code (Hannah):", "2026");
  console.log("--------------------------------------------------\n");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
