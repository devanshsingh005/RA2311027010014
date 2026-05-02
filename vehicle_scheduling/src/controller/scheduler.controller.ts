import { Request, Response } from "express";
import { log } from "logging_middleware";
import { scheduleAllDepots } from "../service/scheduler.service";

export async function getSchedule(_: Request, response: Response): Promise<void> {
  try {
    const results = await scheduleAllDepots();
    await log(
      "backend",
      "info",
      "controller",
      "Vehicle schedule computed successfully, returning results"
    );
    response.status(200).json(results);
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "controller", `Error computing schedule: ${err.message}`);
    response.status(500).json({ message: "Failed to compute vehicle schedule" });
  }
}
