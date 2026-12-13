import { ErlcClient } from "erlc-api";

export function createErlcClient() {
  const key = process.env.ERLC_SERVER_KEY;
  if (!key) return null;
  return new ErlcClient({serverKey:key});
}