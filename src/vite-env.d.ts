/// <reference types="vite/client" />

interface MetaConfig {
  API_VERSION: string;
  tokens: Record<string, string>;
  accounts: Array<{
    id: string;
    name: string;
    currency?: string;
    color: string;
    tokenKey: string;
    overrideStatus?: string;
    overrideNote?: string;
  }>;
}

declare interface Window {
  META_CONFIG: MetaConfig;
}
