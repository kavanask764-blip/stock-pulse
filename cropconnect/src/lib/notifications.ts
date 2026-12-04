import { prisma } from "./prisma";
import { publishToUser } from "./realtime";

export async function notifyUser(input: {
  userId: string;
  type: "OFFER" | "ORDER" | "MESSAGE" | "TRANSPORT" | "STORAGE" | "SYSTEM";
  title: string;
  body: string;
  link?: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link
    }
  });
  publishToUser(input.userId, "notification", notification);
  return notification;
}
