import axios from "axios";

export type Stack = "backend" | "frontend";
export type Level = "debug" | "info" | "warn" | "error" | "fatal";
export type BackendPackage =
  | "cache"
  | "controller"
  | "cron_job"
  | "db"
  | "domain"
  | "handler"
  | "repository"
  | "route"
  | "service";
export type SharedPackage = "auth" | "config" | "middleware" | "utils";
export type Package = BackendPackage | SharedPackage;

const DEFAULT_BASE_URL = "http://20.207.122.201";
const DEFAULT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJkczUzODhAc3JtaXN0LmVkdS5pbiIsImV4cCI6MTc3NzY5ODk0MCwiaWF0IjoxNzc3Njk4MDQwLCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiN2IyN2FlZmEtOGE0ZS00NmNkLTgwM2YtYjMxMmFjZjY1MGVlIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiZGV2YW5zaCBzaW5naCIsInN1YiI6IjkyNmYwNGNhLWE1ODctNDVmNS04ZmZmLTZmZjMwODVlYjgyZSJ9LCJlbWFpbCI6ImRzNTM4OEBzcm1pc3QuZWR1LmluIiwibmFtZSI6ImRldmFuc2ggc2luZ2giLCJyb2xsTm8iOiJyYTIzMTEwMDI3MDEwMDE0IiwiYWNjZXNzQ29kZSI6IlFrYnB4SCIsImNsaWVudElEIjoiOTI2ZjA0Y2EtYTU4Ny00NWY1LThmZmYtNmZmMzA4NWViODJlIiwiY2xpZW50U2VjcmV0IjoibndYRURqcEVDckNlYlJNeiJ9.HVE2yzoqfwlGIvWzWSW6HFN2gxqZ77oYn0fB9j4hGTM";

function getConfig(): { baseUrl: string; token: string } {
  return {
    baseUrl: process.env.EVAL_BASE_URL ?? DEFAULT_BASE_URL,
    token: process.env.EVAL_BEARER_TOKEN ?? DEFAULT_TOKEN
  };
}

export async function log(
  stack: Stack,
  level: Level,
  pkg: Package,
  message: string
): Promise<void> {
  try {
    const { baseUrl, token } = getConfig();

    await axios.post(
      `${baseUrl}/evaluation-service/logs`,
      {
        stack,
        level,
        package: pkg,
        message
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log(`[LOG SENT] ${level} | ${pkg} | ${message}`);
  } catch (error) {
    const err = error as Error;
    console.error(
      `[LOG ERROR] Failed to send log for stack=${stack}, level=${level}, package=${pkg}. Reason: ${err.message}`
    );
  }
}
