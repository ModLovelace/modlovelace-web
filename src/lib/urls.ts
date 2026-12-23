"use client";

import { useSyncExternalStore } from "react";

export const PROD_PORTFOLIO_URL = "https://modlovelace.com";
export const PROD_LAB_URL = "https://lab.modlovelace.com";

export interface DomainUrls {
  portfolioUrl: string;
  labUrl: string;
  isLabHost: boolean;
}

const DEFAULT_URLS: DomainUrls = {
  portfolioUrl: PROD_PORTFOLIO_URL,
  labUrl: PROD_LAB_URL,
  isLabHost: false,
};

const subscribeNoop = () => () => {};

let cachedKey = "";
let cachedClientUrls: DomainUrls = DEFAULT_URLS;

function getClientSnapshot(): DomainUrls {
  const { hostname, protocol, port, pathname } = window.location;
  const key = `${protocol}//${hostname}:${port}${pathname}`;
  if (key === cachedKey) {
    return cachedClientUrls;
  }

  cachedKey = key;
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost");

  if (isLocal) {
    const portSuffix = port ? `:${port}` : "";
    cachedClientUrls = {
      portfolioUrl: `${protocol}//localhost${portSuffix}`,
      labUrl: `${protocol}//lab.localhost${portSuffix}`,
      isLabHost: hostname.startsWith("lab.") || pathname.startsWith("/lab"),
    };
    return cachedClientUrls;
  }

  if (
    hostname === "modlovelace.com" ||
    hostname.endsWith(".modlovelace.com")
  ) {
    cachedClientUrls = {
      portfolioUrl: PROD_PORTFOLIO_URL,
      labUrl: PROD_LAB_URL,
      isLabHost:
        hostname === "lab.modlovelace.com" || pathname.startsWith("/lab"),
    };
    return cachedClientUrls;
  }

  cachedClientUrls = DEFAULT_URLS;
  return cachedClientUrls;
}

function getServerSnapshot(): DomainUrls {
  return DEFAULT_URLS;
}

export function useDomainUrls(): DomainUrls {
  return useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot
  );
}

export function buildLabHref(labUrl: string, entryId?: string): string {
  return entryId ? `${labUrl}/#${entryId}` : labUrl;
}
