import { Router } from "express";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { foodCategories, foodItems } from "../../shared/schema.js";
import { getDb } from "../db.js";

const router = Router();

router.get("/categories", async (_req, res, next) => {
  try {
    const db = getDb();
    const categories = await db
      .select({
        id: foodCategories.id,
        name: foodCategories.name,
        slug: foodCategories.slug,
        description: foodCategories.description,
        imageUrl: foodCategories.imageUrl,
        sortOrder: foodCategories.sortOrder,
        itemCount: sql<number>`count(${foodItems.id})::int`,
      })
      .from(foodCategories)
      .leftJoin(foodItems, eq(foodItems.categoryId, foodCategories.id))
      .groupBy(foodCategories.id)
      .orderBy(asc(foodCategories.sortOrder), asc(foodCategories.name));

    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get("/menu", async (req, res, next) => {
  try {
    const db = getDb();
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const categorySlug =
      typeof req.query.category === "string" ? req.query.category.trim() : "";
    const dietary =
      typeof req.query.dietary === "string" ? req.query.dietary.trim() : "";
    const featured = req.query.featured === "true";
    const chefPick = req.query.chefPick === "true";
    const includeUnavailable =
      req.query.includeUnavailable === "true" && req.user?.role === "admin";
    const sort = typeof req.query.sort === "string" ? req.query.sort : "curated";

    const conditions = [];
    if (!includeUnavailable) {
      conditions.push(eq(foodItems.isAvailable, true));
    }
    if (featured) {
      conditions.push(eq(foodItems.isFeatured, true));
    }
    if (chefPick) {
      conditions.push(eq(foodItems.isChefPick, true));
    }
    if (categorySlug && categorySlug !== "all") {
      conditions.push(eq(foodCategories.slug, categorySlug));
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(foodItems.name, pattern),
          ilike(foodItems.description, pattern),
          ilike(foodItems.longDescription, pattern),
          ilike(foodCategories.name, pattern)
        )
      );
    }
    if (dietary && dietary !== "all") {
      conditions.push(sql`${dietary} = ANY(${foodItems.dietaryLabels})`);
    }

    const orderByClause =
      sort === "price_asc"
        ? [asc(foodItems.priceCents), asc(foodItems.name)]
        : sort === "price_desc"
          ? [desc(foodItems.priceCents), asc(foodItems.name)]
          : sort === "name"
            ? [asc(foodItems.name)]
            : [asc(foodCategories.sortOrder), asc(foodItems.sortOrder), asc(foodItems.name)];

    const items = await db
      .select({
        id: foodItems.id,
        categoryId: foodItems.categoryId,
        categoryName: foodCategories.name,
        categorySlug: foodCategories.slug,
        name: foodItems.name,
        slug: foodItems.slug,
        description: foodItems.description,
        longDescription: foodItems.longDescription,
        priceCents: foodItems.priceCents,
        imageUrl: foodItems.imageUrl,
        dietaryLabels: foodItems.dietaryLabels,
        isFeatured: foodItems.isFeatured,
        isChefPick: foodItems.isChefPick,
        isAvailable: foodItems.isAvailable,
        prepTimeMinutes: foodItems.prepTimeMinutes,
        calories: foodItems.calories,
        allergens: foodItems.allergens,
        sortOrder: foodItems.sortOrder,
      })
      .from(foodItems)
      .innerJoin(foodCategories, eq(foodItems.categoryId, foodCategories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(...orderByClause);

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get("/menu/:idOrSlug", async (req, res, next) => {
  try {
    const db = getDb();
    const param = req.params.idOrSlug;
    const isNumeric = /^\d+$/.test(param);

    const rows = await db
      .select({
        id: foodItems.id,
        categoryId: foodItems.categoryId,
        categoryName: foodCategories.name,
        categorySlug: foodCategories.slug,
        name: foodItems.name,
        slug: foodItems.slug,
        description: foodItems.description,
        longDescription: foodItems.longDescription,
        priceCents: foodItems.priceCents,
        imageUrl: foodItems.imageUrl,
        dietaryLabels: foodItems.dietaryLabels,
        isFeatured: foodItems.isFeatured,
        isChefPick: foodItems.isChefPick,
        isAvailable: foodItems.isAvailable,
        prepTimeMinutes: foodItems.prepTimeMinutes,
        calories: foodItems.calories,
        allergens: foodItems.allergens,
        sortOrder: foodItems.sortOrder,
      })
      .from(foodItems)
      .innerJoin(foodCategories, eq(foodItems.categoryId, foodCategories.id))
      .where(isNumeric ? eq(foodItems.id, Number(param)) : eq(foodItems.slug, param))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }

    res.json({ item: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
