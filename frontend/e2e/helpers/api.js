import fs from "node:fs";
import { request } from "@playwright/test";

export const authFile = "e2e/.auth/user.json";
export const backendURL =
  process.env.E2E_BACKEND_URL || "http://localhost:8000";

export function readToken() {
  const state = JSON.parse(fs.readFileSync(authFile, "utf-8"));
  return state.origins
    ?.flatMap((origin) => origin.localStorage)
    .find((entry) => entry.name === "token")?.value;
}

/**
 * API-Client mit dem Token aus dem Login-Setup. Für Testvorbereitung und
 * Aufräumen, damit Tests den Datenbestand nicht dauerhaft verändern.
 */
export async function apiContext() {
  return request.newContext({
    baseURL: `${backendURL}/api/`,
    extraHTTPHeaders: {
      Authorization: `Bearer ${readToken()}`,
      Accept: "application/json",
    },
  });
}

export async function getJson(api, path, params) {
  const response = await api.get(path, { params });
  if (!response.ok()) {
    throw new Error(`GET ${path} → ${response.status()}`);
  }
  return response.json();
}

export async function putJson(api, path, data) {
  const response = await api.put(path, { data });
  if (!response.ok()) {
    throw new Error(
      `PUT ${path} → ${response.status()}: ${await response.text()}`,
    );
  }
  return response.json();
}
