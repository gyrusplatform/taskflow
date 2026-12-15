import pkg from "../../package.json";

/** Read per request, so changing a variable only needs a restart, not a rebuild. */
export function deployment() {
  return {
    version: process.env.APP_VERSION || pkg.version,
    environment: process.env.APP_ENV || process.env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
  };
}
