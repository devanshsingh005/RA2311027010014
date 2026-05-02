import express from "express";
import { log } from "logging_middleware";
import { schedulerRouter } from "./routes/scheduler.route";

const app = express();
const PORT = 3001;

app.use(express.json());
app.use("/api/v1", schedulerRouter);

app.get("/health", (_, response) => {
  response.status(200).json({ status: "ok", service: "vehicle-scheduling" });
});

app.listen(PORT, async () => {
  await log("backend", "info", "service", "Vehicle scheduling service started on port 3001");
  console.log(`Vehicle scheduling service running on port ${PORT}`);
});
