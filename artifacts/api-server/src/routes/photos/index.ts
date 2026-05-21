import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, photosTable, usersTable } from "@workspace/db";
import {
  ListPhotosResponse,
  CreatePhotoBody,
  DeletePhotoParams,
  GetGalleryStatsResponse,
} from "@workspace/api-zod";
import { requireApproved, requireAdmin } from "../../lib/auth";

const router: IRouter = Router();

router.get("/photos", requireApproved, async (req, res): Promise<void> => {
  const photos = await db.select().from(photosTable).orderBy(photosTable.uploadedAt);
  res.json(ListPhotosResponse.parse(photos.map(p => ({
    ...p,
    uploadedAt: p.uploadedAt.toISOString(),
  }))));
});

router.post("/photos", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePhotoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const adminUser = req.dbUser!;
  const [photo] = await db.insert(photosTable).values({
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    imageUrl: parsed.data.imageUrl,
    uploadedById: adminUser.id,
    uploadedByName: adminUser.name ?? adminUser.email,
  }).returning();

  res.status(201).json({
    ...photo,
    uploadedAt: photo.uploadedAt.toISOString(),
  });
});

router.delete("/photos/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeletePhotoParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [photo] = await db
    .delete(photosTable)
    .where(eq(photosTable.id, params.data.id))
    .returning();

  if (!photo) {
    res.status(404).json({ error: "Photo not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/photos/stats", requireApproved, async (req, res): Promise<void> => {
  const [photoCount] = await db.select({ count: count() }).from(photosTable);
  const [approvedCount] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(eq(usersTable.status, "approved"));
  const [pendingCount] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(eq(usersTable.status, "pending"));

  res.json(GetGalleryStatsResponse.parse({
    totalPhotos: photoCount?.count ?? 0,
    totalApprovedUsers: approvedCount?.count ?? 0,
    totalPendingUsers: pendingCount?.count ?? 0,
  }));
});

export default router;
