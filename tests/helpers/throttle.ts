import type { CDPSession, Page } from "@playwright/test";

/** CDP profiles in bytes/second and milliseconds. */
export const NETWORK_PROFILES = {
  wifi: { throughput: 0, latency: 0, label: "no throttling" },
  "fast-3g": { throughput: 1_600_000 / 8, latency: 562.5, label: "Fast 3G" },
  "slow-3g": { throughput: 400_000 / 8, latency: 2_000, label: "Slow 3G" },
} as const;

export type NetworkProfile = keyof typeof NETWORK_PROFILES;

const sessions = new WeakMap<Page, CDPSession>();

async function cdp(page: Page) {
  let session = sessions.get(page);
  if (!session) {
    session = await page.context().newCDPSession(page);
    sessions.set(page, session);
  }
  return session;
}

export async function applyNetworkProfile(page: Page, profile: NetworkProfile) {
  if (profile === "wifi") return;
  const { throughput, latency } = NETWORK_PROFILES[profile];
  const session = await cdp(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency,
    downloadThroughput: throughput,
    uploadThroughput: throughput / 2,
    connectionType: "cellular3g",
  });
}

export async function applyCpuThrottling(page: Page, rate: 1 | 4 | 6) {
  if (rate === 1) return;
  const session = await cdp(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate });
}

export async function setOffline(page: Page, offline: boolean) {
  const session = await cdp(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
}

export async function clearThrottling(page: Page) {
  const session = await cdp(page);
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
}
