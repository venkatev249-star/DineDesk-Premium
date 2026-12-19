import { eq, sql } from "drizzle-orm";
import {
  foodCategories,
  foodItems,
  orderItems,
  orders,
  paymentRecords,
  reservations,
  users,
} from "../shared/schema.js";
import { hashPassword } from "./auth.js";
import { closeDatabase, getDb, initDatabase } from "./db.js";

function dateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase(): Promise<void> {
  const db = getDb();

  // Check if categories already exist — idempotent seed
  const existingCats = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(foodCategories);
  if ((existingCats[0]?.count ?? 0) > 0) {
    return;
  }

  // 1. Seed Users (Admin, Kitchen, Customer)
  const [adminUser] = await db
    .insert(users)
    .values({
      name: "Henrik Lindqvist",
      email: "admin@dinedesk.com",
      passwordHash: hashPassword("AdminPass!2026"),
      role: "admin",
      phone: "+1 (212) 555-0101",
      address: "42 Mercer Row, SoHo, New York",
    })
    .onConflictDoNothing()
    .returning();

  await db
    .insert(users)
    .values({
      name: "Chef Matteo Conti",
      email: "kitchen@dinedesk.com",
      passwordHash: hashPassword("KitchenPass!2026"),
      role: "kitchen",
      phone: "+1 (212) 555-0102",
      address: "42 Mercer Row, Kitchen Pass",
    })
    .onConflictDoNothing();

  const [customerUser] = await db
    .insert(users)
    .values({
      name: "Claire Ashford",
      email: "claire@example.com",
      passwordHash: hashPassword("GuestPass!2026"),
      role: "customer",
      phone: "+1 (212) 555-0194",
      dietaryPreferences: "Pescatarian options preferred, no shellfish allergy.",
      address: "118 Waverly Place, Apt 4B, New York",
    })
    .onConflictDoNothing()
    .returning();

  await db
    .insert(users)
    .values({
      name: "Julian Vance",
      email: "julian@example.com",
      passwordHash: hashPassword("GuestPass!2026"),
      role: "customer",
      phone: "+1 (917) 555-0148",
      dietaryPreferences: "Low sodium",
      address: "240 West 14th Street, New York",
    })
    .onConflictDoNothing();

  const guestId = customerUser?.id ?? null;

  // 2. Seed Food Categories
  const categoryDefs = [
    {
      name: "Starters",
      slug: "starters",
      description: "Delicate opening plates designed to awaken the palate.",
      imageUrl: "/images/dish-scallops.jpg",
      sortOrder: 1,
    },
    {
      name: "Signature Mains",
      slug: "signature-mains",
      description: "Seasonal centrepieces showcasing coastal harvest and heritage produce.",
      imageUrl: "/images/dish-sea-bass.jpg",
      sortOrder: 2,
    },
    {
      name: "From the Grill",
      slug: "from-the-grill",
      description: "Dry-aged cuts and heritage roasts finished over white oak embers.",
      imageUrl: "/images/dish-beef-wagyu.jpg",
      sortOrder: 3,
    },
    {
      name: "Artisanal Pasta",
      slug: "artisanal-pasta",
      description: "Hand-rolled egg pastas and slow-simmered coastal reductions.",
      imageUrl: "/images/dish-lobster-pasta.jpg",
      sortOrder: 4,
    },
    {
      name: "Desserts",
      slug: "desserts",
      description: "Refined patisserie balancing texture, bitterness, and warmth.",
      imageUrl: "/images/dish-tart.jpg",
      sortOrder: 5,
    },
    {
      name: "Cellar & Elixirs",
      slug: "cellar-elixirs",
      description: "Botanical house cocktails and zero-proof pairings crafted tableside.",
      imageUrl: "/images/drink-cocktail.jpg",
      sortOrder: 6,
    },
  ];

  const insertedCats = await db
    .insert(foodCategories)
    .values(categoryDefs)
    .returning();

  const catIdBySlug = new Map(insertedCats.map((c) => [c.slug, c.id]));

  // 3. Seed Food Items (18 luxury curated dishes)
  const itemDefs = [
    {
      categoryId: catIdBySlug.get("starters")!,
      name: "Seared Hokkaido Scallops",
      slug: "seared-hokkaido-scallops",
      description: "Golden sea scallops over saffron beurre blanc, charred fennel, and sea herbs.",
      longDescription:
        "Wild-harvested Hokkaido scallops seared in cultured Normandy butter until caramelized, paired with delicate saffron beurre blanc, wood-charred baby fennel, and crisp citrus sea fennel.",
      priceCents: 2800,
      imageUrl: "/images/dish-scallops.jpg",
      dietaryLabels: ["Signature", "Gluten-Free", "Seafood"],
      isFeatured: true,
      isChefPick: true,
      prepTimeMinutes: 14,
      calories: 320,
      allergens: "Shellfish, Dairy",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("starters")!,
      name: "Heirloom Tomato & Burrata",
      slug: "heirloom-tomato-burrata",
      description: "Creamy Pugliese burrata, sun-ripened heirloom tomatoes, cold-pressed basil oil, sourdough.",
      longDescription:
        "Hand-pulled burrata sourced weekly, layered alongside yellow and crimson heirloom tomatoes dressed in twelve-year Modena balsamic, garden basil oil, and blistered levain toast.",
      priceCents: 2200,
      imageUrl: "/images/dish-pavlova.jpg",
      dietaryLabels: ["Vegetarian"],
      isFeatured: true,
      isChefPick: false,
      prepTimeMinutes: 10,
      calories: 410,
      allergens: "Dairy, Gluten",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("starters")!,
      name: "Artisanal Mezze & Focaccia",
      slug: "artisanal-mezze-focaccia",
      description: "Warm rosemary focaccia, whipped ricotta, marinated olives, and estate olive oil.",
      longDescription:
        "An inviting table opener featuring naturally leavened focaccia baked fresh every service, lemon-zest whipped ricotta, Castelvetrano olives, cultured sea-salt butter, and early-harvest olive oil.",
      priceCents: 2400,
      imageUrl: "/images/dish-risotto.jpg",
      dietaryLabels: ["Vegetarian"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 8,
      calories: 560,
      allergens: "Dairy, Gluten",
      sortOrder: 3,
    },
    {
      categoryId: catIdBySlug.get("starters")!,
      name: "Garden Fennel Velouté",
      slug: "garden-fennel-veloute",
      description: "Silky roasted fennel and white asparagus soup finished with toasted pistachio oil.",
      longDescription:
        "Slow-roasted sweet fennel and tender white asparagus blended with vegetable consommé, crowned with herb oil and crunchy Sicilian pistachio crumble.",
      priceCents: 1900,
      imageUrl: "/images/dish-scallops.jpg",
      dietaryLabels: ["Vegan", "Gluten-Free", "Dairy-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 12,
      calories: 240,
      allergens: "Tree Nuts (Pistachio)",
      sortOrder: 4,
    },
    {
      categoryId: catIdBySlug.get("signature-mains")!,
      name: "Wild Mediterranean Sea Bass",
      slug: "wild-mediterranean-sea-bass",
      description: "Crispy-skinned sea bass, champagne herb velouté, braised baby artichokes.",
      longDescription:
        "Line-caught Mediterranean sea bass crisped skin-side down, resting in a velvety champagne and tarragon reduction with tender violet artichokes and preserved lemon.",
      priceCents: 4600,
      imageUrl: "/images/dish-sea-bass.jpg",
      dietaryLabels: ["Signature", "Gluten-Free", "Seafood"],
      isFeatured: true,
      isChefPick: true,
      prepTimeMinutes: 22,
      calories: 480,
      allergens: "Fish, Dairy",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("signature-mains")!,
      name: "Honey-Lacquered Duck Breast",
      slug: "honey-lacquered-duck-breast",
      description: "Rosy aged duck breast, spiced plum reduction, parsnip silk, roasted figs.",
      longDescription:
        "Fourteen-day dry-aged duck breast brushed with wildflower honey and coriander glaze, sliced tableside alongside roasted black mission figs and silky brown-butter parsnip purée.",
      priceCents: 4400,
      imageUrl: "/images/dish-duck.jpg",
      dietaryLabels: ["Signature", "Gluten-Free"],
      isFeatured: true,
      isChefPick: true,
      prepTimeMinutes: 24,
      calories: 620,
      allergens: "Dairy",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("signature-mains")!,
      name: "Charred Heirloom Cauliflower Steak",
      slug: "charred-cauliflower-steak",
      description: "Wood-roasted cauliflower, saffron romesco, caper-raisin emulsion, toasted almonds.",
      longDescription:
        "A thick hearth-roasted cauliflower steak basted in smoked garlic oil, finished on vibrant saffron almond romesco with pickled golden raisins and crispy curry leaves.",
      priceCents: 3200,
      imageUrl: "/images/dish-risotto.jpg",
      dietaryLabels: ["Vegan", "Gluten-Free", "Dairy-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 20,
      calories: 380,
      allergens: "Tree Nuts (Almond)",
      sortOrder: 3,
    },
    {
      categoryId: catIdBySlug.get("from-the-grill")!,
      name: "Dry-Aged Wagyu Tenderloin",
      slug: "dry-aged-wagyu-tenderloin",
      description: "28-day dry-aged tenderloin, black truffle jus, pomme purée, glazed carrots.",
      longDescription:
        "Prime center-cut Wagyu tenderloin kissed by white oak embers, rested with thyme butter and plated with Périgord truffle jus, Robuchon-style potato purée, and honeyed heirloom carrots.",
      priceCents: 6800,
      imageUrl: "/images/dish-beef-wagyu.jpg",
      dietaryLabels: ["Signature", "Gluten-Free"],
      isFeatured: true,
      isChefPick: true,
      prepTimeMinutes: 26,
      calories: 740,
      allergens: "Dairy",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("from-the-grill")!,
      name: "Herb-Crusted Rack of Lamb",
      slug: "herb-crusted-rack-of-lamb",
      description: "French-trimmed lamb rack, rosemary jus, charred broccolini, roasted sunchokes.",
      longDescription:
        "Pasture-raised lamb coated in Dijon mustard and fresh Provençal herbs, roasted pink over oak charcoal and accompanied by velvety rosemary bone jus and charred broccolini.",
      priceCents: 5400,
      imageUrl: "/images/dish-lamb.jpg",
      dietaryLabels: ["Signature", "Gluten-Free"],
      isFeatured: true,
      isChefPick: false,
      prepTimeMinutes: 28,
      calories: 690,
      allergens: "Mustard",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("from-the-grill")!,
      name: "Ember-Grilled Atlantic Halibut",
      slug: "ember-grilled-atlantic-halibut",
      description: "Thick-cut halibut fillet, smoked clam emulsion, charred leeks, dill oil.",
      longDescription:
        "Sustainably line-caught Atlantic halibut grilled gently over fruitwood coals, glazed with citrus herb butter and served alongside charred baby leeks and delicate clam froth.",
      priceCents: 4800,
      imageUrl: "/images/dish-sea-bass.jpg",
      dietaryLabels: ["Gluten-Free", "Seafood"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 22,
      calories: 440,
      allergens: "Fish, Shellfish, Dairy",
      sortOrder: 3,
    },
    {
      categoryId: catIdBySlug.get("artisanal-pasta")!,
      name: "Lobster Saffron Tagliolini",
      slug: "lobster-saffron-tagliolini",
      description: "Handmade saffron tagliolini, butter-poached lobster, blistered tomatoes, lemon zest.",
      longDescription:
        "Paper-thin egg pasta infused with Kashmiri saffron, tossed with sweet Maine lobster medallions, slow-roasted cherry tomatoes, Calabrian chili warmth, and Amalfi lemon zest.",
      priceCents: 4900,
      imageUrl: "/images/dish-lobster-pasta.jpg",
      dietaryLabels: ["Signature", "Seafood", "Spicy"],
      isFeatured: true,
      isChefPick: true,
      prepTimeMinutes: 18,
      calories: 610,
      allergens: "Shellfish, Gluten, Eggs, Dairy",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("artisanal-pasta")!,
      name: "Chanterelle & Black Truffle Risotto",
      slug: "chanterelle-truffle-risotto",
      description: "Acquerello carnaroli rice, wild chanterelles, aged Parmigiano, shaved truffle.",
      longDescription:
        "Aged Acquerello rice slowly hydrated in roasted mushroom broth, mantecato with 36-month Parmigiano-Reggiano, golden chanterelles, crispy sage leaves, and fresh shaved truffle.",
      priceCents: 3800,
      imageUrl: "/images/dish-risotto.jpg",
      dietaryLabels: ["Vegetarian", "Gluten-Free"],
      isFeatured: false,
      isChefPick: true,
      prepTimeMinutes: 22,
      calories: 590,
      allergens: "Dairy",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("artisanal-pasta")!,
      name: "Brown Butter Sage Agnolotti",
      slug: "brown-butter-sage-agnolotti",
      description: "Handmade roasted squash agnolotti, hazelnut brown butter, aged balsamic pearls.",
      longDescription:
        "Delicate hand-folded pasta pillows filled with caramelized honeynut squash and mascarpone, dressed in nutty brown butter, toasted Piedmont hazelnuts, and crisp sage.",
      priceCents: 3400,
      imageUrl: "/images/dish-lobster-pasta.jpg",
      dietaryLabels: ["Vegetarian"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 16,
      calories: 540,
      allergens: "Gluten, Dairy, Eggs, Tree Nuts",
      sortOrder: 3,
    },
    {
      categoryId: catIdBySlug.get("desserts")!,
      name: "Valrhona Dark Chocolate Tart",
      slug: "valrhona-dark-chocolate-tart",
      description: "70% Guanaja chocolate ganache, edible gold leaf, espresso gelato, roasted hazelnuts.",
      longDescription:
        "Crisp cacao sablé shell filled with bittersweet Valrhona Guanaja ganache, crowned with delicate 24k gold leaf, single-origin espresso gelato, and flaky Maldon salt.",
      priceCents: 1800,
      imageUrl: "/images/dish-tart.jpg",
      dietaryLabels: ["Signature", "Vegetarian"],
      isFeatured: true,
      isChefPick: false,
      prepTimeMinutes: 8,
      calories: 460,
      allergens: "Dairy, Gluten, Eggs, Tree Nuts",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("desserts")!,
      name: "Saffron Poached Pear Pavlova",
      slug: "saffron-poached-pear-pavlova",
      description: "Crisp vanilla bean meringue, saffron-poached pear, mascarpone cream, pistachios.",
      longDescription:
        "Airy baked meringue nest topped with wine-and-saffron poached Comice pear ribbons, lightly sweetened mascarpone chantilly, and crushed roasted emerald pistachios.",
      priceCents: 1600,
      imageUrl: "/images/dish-pavlova.jpg",
      dietaryLabels: ["Vegetarian", "Gluten-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 6,
      calories: 330,
      allergens: "Eggs, Dairy, Tree Nuts",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("cellar-elixirs")!,
      name: "Emerald Botanical Coupe",
      slug: "emerald-botanical-coupe",
      description: "Distilled garden gin, green chartreuse mist, cucumber-basil cordial, charred rosemary.",
      longDescription:
        "Our signature aperitif balancing crisp botanical gin, subtle herbal liqueur, house-clarified cucumber and Thai basil cordial, finished with aromatic charred rosemary smoke.",
      priceCents: 1900,
      imageUrl: "/images/drink-cocktail.jpg",
      dietaryLabels: ["Signature", "Vegan", "Gluten-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 5,
      calories: 145,
      allergens: "None",
      sortOrder: 1,
    },
    {
      categoryId: catIdBySlug.get("cellar-elixirs")!,
      name: "Verbena & Yuzu Zero-Proof Spritz",
      slug: "verbena-yuzu-spritz",
      description: "Cold-infused lemon verbena, sparkling yuzu juice, white grape mist, thyme sprig.",
      longDescription:
        "An effervescent alcohol-free pairing crafted with steeped garden lemon verbena, Japanese yuzu zest, dry sparkling verjus, and crystal block ice.",
      priceCents: 1400,
      imageUrl: "/images/drink-cocktail.jpg",
      dietaryLabels: ["Vegan", "Gluten-Free", "Dairy-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 4,
      calories: 70,
      allergens: "None",
      sortOrder: 2,
    },
    {
      categoryId: catIdBySlug.get("cellar-elixirs")!,
      name: "Smoked Fig Old Fashioned",
      slug: "smoked-fig-old-fashioned",
      description: "Small-batch rye, caramelized black fig syrup, walnut bitters, flamed orange peel.",
      longDescription:
        "Velvety rye whiskey stirred slowly over hand-carved ice with house-reduced black fig nectar, aromatic walnut bitters, and expressed blood orange oil.",
      priceCents: 2100,
      imageUrl: "/images/drink-cocktail.jpg",
      dietaryLabels: ["Vegan", "Gluten-Free"],
      isFeatured: false,
      isChefPick: false,
      prepTimeMinutes: 5,
      calories: 185,
      allergens: "Tree Nuts (Walnut)",
      sortOrder: 3,
    },
  ];

  const insertedItems = await db.insert(foodItems).values(itemDefs).returning();
  const itemBySlug = new Map(insertedItems.map((i) => [i.slug, i]));

  // 4. Seed Historical & Live Orders (so Admin & Kitchen dashboards shine immediately)
  const seedOrders = [
    {
      orderNumber: "DD-2026-1041",
      userId: guestId,
      customerName: "Claire Ashford",
      customerEmail: "claire@example.com",
      customerPhone: "+1 (212) 555-0194",
      orderType: "dine_in" as const,
      tableNumber: "12",
      status: "completed" as const,
      daysAgo: 6,
      paymentMethod: "demo_card" as const,
      items: [
        { slug: "seared-hokkaido-scallops", qty: 1 },
        { slug: "wild-mediterranean-sea-bass", qty: 1 },
        { slug: "valrhona-dark-chocolate-tart", qty: 1 },
      ],
    },
    {
      orderNumber: "DD-2026-1042",
      userId: null,
      customerName: "Elena Rostova",
      customerEmail: "elena.r@example.com",
      customerPhone: "+1 (212) 555-0163",
      orderType: "delivery" as const,
      deliveryAddress: "78 Crosby Street, Penthouse 2",
      status: "completed" as const,
      daysAgo: 4,
      paymentMethod: "apple_pay_demo" as const,
      items: [
        { slug: "dry-aged-wagyu-tenderloin", qty: 2 },
        { slug: "chanterelle-truffle-risotto", qty: 1 },
      ],
    },
    {
      orderNumber: "DD-2026-1043",
      userId: guestId,
      customerName: "Claire Ashford",
      customerEmail: "claire@example.com",
      customerPhone: "+1 (212) 555-0194",
      orderType: "takeaway" as const,
      status: "completed" as const,
      daysAgo: 2,
      paymentMethod: "demo_card" as const,
      items: [
        { slug: "lobster-saffron-tagliolini", qty: 2 },
        { slug: "saffron-poached-pear-pavlova", qty: 1 },
      ],
    },
    {
      orderNumber: "DD-2026-1044",
      userId: null,
      customerName: "Marcus Sterling",
      customerEmail: "marcus@example.com",
      customerPhone: "+1 (646) 555-0182",
      orderType: "dine_in" as const,
      tableNumber: "4",
      status: "ready" as const,
      daysAgo: 0,
      minsAgo: 28,
      paymentMethod: "pay_at_table" as const,
      items: [
        { slug: "herb-crusted-rack-of-lamb", qty: 1 },
        { slug: "emerald-botanical-coupe", qty: 2 },
      ],
    },
    {
      orderNumber: "DD-2026-1045",
      userId: null,
      customerName: "Sophia Laurent",
      customerEmail: "sophia@example.com",
      customerPhone: "+1 (212) 555-0129",
      orderType: "dine_in" as const,
      tableNumber: "9",
      status: "preparing" as const,
      daysAgo: 0,
      minsAgo: 14,
      paymentMethod: "demo_card" as const,
      items: [
        { slug: "heirloom-tomato-burrata", qty: 1 },
        { slug: "honey-lacquered-duck-breast", qty: 2 },
        { slug: "valrhona-dark-chocolate-tart", qty: 1 },
      ],
    },
    {
      orderNumber: "DD-2026-1046",
      userId: null,
      customerName: "Arthur Pendelton",
      customerEmail: "arthur@example.com",
      customerPhone: "+1 (917) 555-0115",
      orderType: "takeaway" as const,
      status: "pending" as const,
      daysAgo: 0,
      minsAgo: 4,
      paymentMethod: "cash_on_pickup" as const,
      items: [
        { slug: "dry-aged-wagyu-tenderloin", qty: 1 },
        { slug: "seared-hokkaido-scallops", qty: 1 },
      ],
    },
  ];

  for (const so of seedOrders) {
    let subtotal = 0;
    const resolvedLines = so.items.map((line) => {
      const item = itemBySlug.get(line.slug)!;
      const lineTotal = item.priceCents * line.qty;
      subtotal += lineTotal;
      return {
        foodItemId: item.id,
        itemName: item.name,
        unitPriceCents: item.priceCents,
        quantity: line.qty,
        lineTotalCents: lineTotal,
        imageUrl: item.imageUrl,
        specialNotes: "",
      };
    });
    const tax = Math.round(subtotal * 0.085);
    const serviceFee = so.orderType === "delivery" ? 600 : 0;
    const total = subtotal + tax + serviceFee;
    const createdAt = new Date(
      Date.now() -
        so.daysAgo * 24 * 60 * 60 * 1000 -
        ((so as { minsAgo?: number }).minsAgo ?? 0) * 60 * 1000
    );

    const [createdOrder] = await db
      .insert(orders)
      .values({
        orderNumber: so.orderNumber,
        userId: so.userId,
        customerName: so.customerName,
        customerEmail: so.customerEmail,
        customerPhone: so.customerPhone,
        orderType: so.orderType,
        tableNumber: (so as { tableNumber?: string }).tableNumber ?? "",
        deliveryAddress: (so as { deliveryAddress?: string }).deliveryAddress ?? "",
        specialInstructions: so.orderNumber === "DD-2026-1045" ? "Duck medium-rare, sauce on the side." : "",
        status: so.status,
        subtotalCents: subtotal,
        taxCents: tax,
        serviceFeeCents: serviceFee,
        totalCents: total,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    await db.insert(orderItems).values(
      resolvedLines.map((line) => ({
        ...line,
        orderId: createdOrder.id,
      }))
    );

    await db.insert(paymentRecords).values({
      orderId: createdOrder.id,
      paymentMethod: so.paymentMethod,
      status:
        so.paymentMethod === "pay_at_table" || so.paymentMethod === "cash_on_pickup"
          ? (so.status as string) === "completed"
            ? "demo_paid"
            : "pending"
          : "demo_paid",
      amountCents: total,
      currency: "USD",
      referenceCode: `DEMO-${so.orderNumber.replace("DD-", "")}`,
      isDemo: true,
      createdAt,
    });
  }

  // 5. Seed Reservations
  await db.insert(reservations).values([
    {
      confirmationCode: "RES-8841",
      userId: guestId,
      customerName: "Claire Ashford",
      customerEmail: "claire@example.com",
      customerPhone: "+1 (212) 555-0194",
      reservationDate: dateOffset(2),
      reservationTime: "19:30",
      guestCount: 2,
      tablePreference: "Window Alcove",
      occasion: "Anniversary",
      specialRequests: "Quiet corner table if possible, chilled sparkling water on arrival.",
      status: "confirmed",
    },
    {
      confirmationCode: "RES-8842",
      userId: null,
      customerName: "Victoria Sterling",
      customerEmail: "victoria.s@example.com",
      customerPhone: "+1 (212) 555-0177",
      reservationDate: dateOffset(0),
      reservationTime: "19:00",
      guestCount: 4,
      tablePreference: "Main Dining Room",
      occasion: "Business Dinner",
      specialRequests: "One gluten-free guest.",
      status: "confirmed",
    },
    {
      confirmationCode: "RES-8843",
      userId: null,
      customerName: "David Morales",
      customerEmail: "david.m@example.com",
      customerPhone: "+1 (646) 555-0133",
      reservationDate: dateOffset(0),
      reservationTime: "20:00",
      guestCount: 2,
      tablePreference: "Chef's Counter",
      occasion: "Romantic Evening",
      specialRequests: "Tasting menu pairing interest.",
      status: "seated",
    },
    {
      confirmationCode: "RES-8844",
      userId: guestId,
      customerName: "Claire Ashford",
      customerEmail: "claire@example.com",
      customerPhone: "+1 (212) 555-0194",
      reservationDate: dateOffset(-6),
      reservationTime: "20:30",
      guestCount: 4,
      tablePreference: "Private Garden Terrace",
      occasion: "Birthday Celebration",
      specialRequests: "Chocolate tart with candle.",
      status: "completed",
    },
  ]);

  if (adminUser) {
    console.log("✓ DineDesk demo database seeded (admin, kitchen, customer, 6 categories, 18 dishes, orders, reservations).");
  }
}

// Allow running standalone via `npm run db:seed`
const isDirectRun =
  process.argv[1]?.replace(/\\/g, "/").endsWith("server/seed.ts") ||
  process.argv[1]?.replace(/\\/g, "/").endsWith("server/seed.js");

if (isDirectRun) {
  initDatabase()
    .then(() => seedDatabase())
    .then(async () => {
      const db = getDb();
      const [u] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
      const [f] = await db.select({ count: sql<number>`count(*)::int` }).from(foodItems);
      console.log(`Seed complete: ${u?.count ?? 0} users, ${f?.count ?? 0} menu items.`);
      await closeDatabase();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
