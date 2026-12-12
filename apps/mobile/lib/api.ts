import Constants from "expo-constants";

const useExpoTunnel = __DEV__ && process.env.EXPO_PUBLIC_API_MODE === "expo-tunnel";

function resolveApiUrl() {
  if (!useExpoTunnel) {
    return process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api";
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) throw new Error("Ponovno odpri projekt prek Expo tunela.");
  // Expo SDK 58's account tunnel uses an HTTPS on.expo.app host.
  const origin = hostUri.includes("://") ? new URL(hostUri) : new URL(`https://${hostUri}`);
  if (origin.protocol !== "https:") throw new Error("API tunel zahteva HTTPS povezavo.");
  return `${origin.origin}/_studybuddy/api`;
}

export const API_URL = resolveApiUrl();

export type DemoUser = {
  id: string;
  email: string;
  displayName: string;
  faculty: string;
  programme: string;
  studyYear: string;
};

export type StudyGroup = {
  id: string;
  name: string;
  subject: string;
  description: string;
  joinCode: string;
  isOpen: boolean;
  memberships?: { userId: string; user?: { id: string; displayName: string } }[];
  owner?: { id: string; displayName: string };
  _count?: { memberships: number };
  posts?: GroupPost[];
  events?: StudyEvent[];
};

export type GroupPost = {
  id: string;
  content: string;
  type: "POST" | "QUESTION" | "MATERIAL";
  resourceUrl?: string | null;
  createdAt: string;
  author: { displayName: string };
};

export type StudyEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  location: string;
  group: { id: string; name: string; subject: string };
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (useExpoTunnel) {
    headers.set("x-studybuddy-dev-token", process.env.EXPO_PUBLIC_DEV_API_TOKEN ?? "");
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error ?? `Napaka strežnika (${response.status}).`);
  return payload as T;
}

export function reportError(error: unknown) {
  return error instanceof Error ? error.message : "Povezava s strežnikom ni uspela.";
}
