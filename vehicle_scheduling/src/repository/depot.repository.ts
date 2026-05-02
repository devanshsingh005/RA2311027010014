import axios from "axios";
import { log } from "logging_middleware";
import { BASE_URL, TOKEN } from "../config/constants";
import { Depot, Vehicle } from "../domain/types";

const getHeaders = () => ({
  Authorization: `Bearer ${TOKEN}`,
  "Content-Type": "application/json"
});

export async function fetchDepots(): Promise<Depot[]> {
  await log("backend", "info", "repository", "Fetching all depots from evaluation service");

  try {
    const response = await axios.get<{ data?: Depot[]; depots?: Depot[] }>(
      `${BASE_URL}/evaluation-service/depots`,
      { headers: getHeaders() }
    );

    const depots = response.data?.data ?? response.data?.depots ?? (response.data as unknown as Depot[]);
    return Array.isArray(depots) ? depots : [];
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "repository", `Failed to fetch depots: ${err.message}`);
    throw error;
  }
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  await log("backend", "info", "repository", "Fetching all vehicles from evaluation service");

  try {
    const response = await axios.get<{ data?: Vehicle[]; vehicles?: Vehicle[] }>(
      `${BASE_URL}/evaluation-service/vehicles`,
      { headers: getHeaders() }
    );

    const vehicles =
      response.data?.data ?? response.data?.vehicles ?? (response.data as unknown as Vehicle[]);
    return Array.isArray(vehicles) ? vehicles : [];
  } catch (error) {
    const err = error as Error;
    await log("backend", "error", "repository", `Failed to fetch vehicles: ${err.message}`);
    throw error;
  }
}
