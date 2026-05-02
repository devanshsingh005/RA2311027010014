import { log } from "logging_middleware";
import { Notification, PrioritisedNotification } from "../domain/types";
import { fetchNotifications } from "../repository/notification.repository";
import { getTopNNotifications } from "./priorityInbox.service";

export async function getAllNotifications(): Promise<Notification[]> {
  await log("backend", "info", "service", "Loading all notifications from repository");
  return fetchNotifications();
}

export async function getPriorityInbox(limit: number): Promise<PrioritisedNotification[]> {
  await log("backend", "info", "service", `Computing priority inbox with limit ${limit}`);
  const notifications = await fetchNotifications();
  return getTopNNotifications(notifications, limit);
}
