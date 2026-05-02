import { Router } from "express";
import { log } from "logging_middleware";
import { getSchedule } from "../controller/scheduler.controller";

export const schedulerRouter = Router();

void log("backend", "info", "route", "GET /schedule route registered");
schedulerRouter.get("/schedule", getSchedule);
