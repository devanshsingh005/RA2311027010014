import { Request, Response } from "express";
import { log } from "logging_middleware";
import { getAllNotifications, getPriorityInbox } from "../service/notification.service";

export async function getAllNotificationsHandler(_: Request, response: Response): Promise<void> {
  await log("backend", "info", "controller", "Fetching all notifications");

  try {
    const notifications = await getAllNotifications();
    response.status(200).json(notifications);
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "controller", `Controller error: ${err.message}`);
    response.status(500).json({ message: "Failed to fetch notifications" });
  }
}

export async function getPriorityInboxHandler(request: Request, response: Response): Promise<void> {
  const limit = Number(request.query.limit ?? 10);
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 10;

  await log("backend", "info", "controller", `Priority inbox requested with limit ${safeLimit}`);

  try {
    const notifications = await getPriorityInbox(safeLimit);
    response.status(200).json(notifications);
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "controller", `Controller error: ${err.message}`);
    response.status(500).json({ message: "Failed to fetch priority inbox" });
  }
}
