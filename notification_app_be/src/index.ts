import express from "express";
import { log } from "logging_middleware";
import { PORT } from "./config/constants";
import { notificationRouter } from "./routes/notification.route";

const app = express();

app.use(express.json());
app.use("/api/v1", notificationRouter);

app.get("/health", (_, response) => {
  response.status(200).json({ status: "ok", service: "notification-service" });
});

app.listen(PORT, async () => {
  await log("backend", "info", "service", "Notification service started on port 3002");
  console.log(`Notification service running on port ${PORT}`);
});
