import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE_NAME = "active_user_id";

// Helper to get active user ID from cookies
export async function getActiveUserId(): Promise<string> {
  const cookieStore = await cookies();
  const activeId = cookieStore.get(COOKIE_NAME)?.value;
  
  if (activeId) {
    return activeId;
  }

  // Fallback: Return the student's ID (Rashmi) if no cookie is set.
  // We will search for a STUDENT user in the database.
  try {
    const defaultStudent = await db.user.findFirst({
      where: { role: "STUDENT" },
    });
    return defaultStudent?.id || "";
  } catch (error) {
    console.error("Failed to fetch default student:", error);
    return "";
  }
}

// Helper to get full active user profile
export async function getActiveUser() {
  const userId = await getActiveUserId();
  if (!userId) return null;

  try {
    return await db.user.findUnique({
      where: { id: userId },
      include: {
        family: {
          include: {
            users: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("Failed to fetch active user:", error);
    return null;
  }
}

// Helper to set active user ID
export async function setActiveUserId(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, userId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 1 week
    httpOnly: true,
    sameSite: "lax",
  });
}
