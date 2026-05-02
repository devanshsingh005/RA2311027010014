import { Router } from "express";
import { log } from "logging_middleware";
import {
  getAllNotificationsHandler,
  getPriorityInboxHandler
} from "../controller/notification.controller";

export const notificationRouter = Router();

void log("backend", "info", "route", "GET /notifications route registered");
notificationRouter.get("/notifications", getAllNotificationsHandler);

void log("backend", "info", "route", "GET /notifications/priority route registered");
notificationRouter.get("/notifications/priority", getPriorityInboxHandler);
