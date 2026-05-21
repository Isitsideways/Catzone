import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  GetCurrentUserResponse,
  ListPendingUsersResponse,
  ListUsersResponse,
  ApproveUserParams,
  ApproveUserResponse,
  RejectUserParams,
  RejectUserResponse,
} from "@workspace/api-zod";
import { requireAuth, requireApproved, requireAdmin } from "../../lib/auth";

const router: IRouter = Router();

// JIT provision or fetch current user
router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const clerkId = req.clerkId!;
  const auth = getAuth(req);

  let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));

  if (!user) {
    // JIT provision new user
    const clerkEmail = auth.sessionClaims?.email as string | undefined ?? "unknown@example.com";
    const clerkName = auth.sessionClaims?.name as string | undefined ?? null;
    const clerkAvatar = auth.sessionClaims?.picture as string | undefined ?? null;

    const [newUser] = await db.insert(usersTable).values({
      clerkId,
      email: clerkEmail,
      name: clerkName,
      avatarUrl: clerkAvatar,
      status: "pending",
      role: "user",
    }).returning();
    user = newUser;
  }

  res.json(GetCurrentUserResponse.parse({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));
});

router.get("/users/pending", requireAdmin, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable).where(eq(usersTable.status, "pending"));
  res.json(ListPendingUsersResponse.parse(users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() }))));
});

router.get("/users", requireAdmin, async (req, res): Promise<void> => {
  const users = await db.select().from(usersTable);
  res.json(ListUsersResponse.parse(users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() }))));
});

router.patch("/users/:id/approve", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ApproveUserParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set({ status: "approved" })
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(ApproveUserResponse.parse({ ...user, createdAt: user.createdAt.toISOString() }));
});

router.patch("/users/:id/reject", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = RejectUserParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set({ status: "rejected" })
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(RejectUserResponse.parse({ ...user, createdAt: user.createdAt.toISOString() }));
});

export default router;
