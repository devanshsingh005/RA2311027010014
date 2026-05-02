import axios from "axios";
import { log } from "logging_middleware";
import { BASE_URL, TOKEN } from "../config/constants";
import { Notification } from "../domain/types";

const getHeaders = () => ({
  Authorization: `Bearer ${TOKEN}`,
  "Content-Type": "application/json"
});

export async function fetchNotifications(): Promise<Notification[]> {
  await log("backend", "info", "repository", "Fetching notifications from evaluation service");

  try {
    const response = await axios.get<
      Notification[] | { data?: Notification[]; notifications?: Notification[] }
    >(`${BASE_URL}/evaluation-service/notifications`, {
      headers: getHeaders()
    });

    const data = Array.isArray(response.data)
      ? response.data
      : response.data.data ?? response.data.notifications ?? [];

    await log("backend", "info", "repository", `Fetched ${data.length} notifications successfully`);
    return data;
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "repository", `Failed to fetch notifications: ${err.message}`);
    throw error;
  }
}
