import { log } from "logging_middleware";
import { fetchDepots, fetchVehicles } from "../repository/depot.repository";
import { ScheduleResult, Vehicle } from "../domain/types";

function knapsack(vehicles: Vehicle[], capacity: number): Vehicle[] {
  const n = vehicles.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i += 1) {
    const vehicle = vehicles[i - 1];

    for (let w = 0; w <= capacity; w += 1) {
      if (vehicle.Duration > w) {
        dp[i][w] = dp[i - 1][w];
      } else {
        const skip = dp[i - 1][w];
        const take = dp[i - 1][w - vehicle.Duration] + vehicle.Impact;
        dp[i][w] = Math.max(skip, take);
      }
    }
  }

  const selected: Vehicle[] = [];
  let remainingCapacity = capacity;

  for (let i = n; i > 0; i -= 1) {
    if (dp[i][remainingCapacity] !== dp[i - 1][remainingCapacity]) {
      const picked = vehicles[i - 1];
      selected.push(picked);
      remainingCapacity -= picked.Duration;
    }
  }

  return selected.reverse();
}

export async function scheduleAllDepots(): Promise<ScheduleResult[]> {
  await log("backend", "info", "service", "Starting vehicle scheduling for all depots");

  const depots = await fetchDepots();
  const vehicles = await fetchVehicles();

  const results: ScheduleResult[] = [];

  for (const depot of depots) {
    await log(
      "backend",
      "info",
      "service",
      `Running knapsack for depot ${depot.ID} with budget ${depot.MechanicHours} hours and ${vehicles.length} tasks`
    );

    const selectedTasks = knapsack(vehicles, depot.MechanicHours);
    const totalImpact = selectedTasks.reduce((sum, task) => sum + task.Impact, 0);
    const totalDuration = selectedTasks.reduce((sum, task) => sum + task.Duration, 0);

    await log(
      "backend",
      "info",
      "service",
      `Knapsack complete for depot ${depot.ID}: selected ${selectedTasks.length} tasks with total impact ${totalImpact}`
    );

    results.push({
      depotID: depot.ID,
      mechanicHoursBudget: depot.MechanicHours,
      selectedTasks,
      totalImpact,
      totalDuration
    });
  }

  await log("backend", "info", "service", `Scheduling complete for ${depots.length} depots`);
  return results;
}
