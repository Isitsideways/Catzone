import type { User } from "@workspace/db";

declare global {
  namespace Express {
    interface Request {
      clerkId?: string;
      dbUser?: User;
    }
  }
}
