const { getDefaultConfig } = require("expo/metro-config");
const { createDevApiProxy } = require("./scripts/dev-api-proxy.cjs");

const config = getDefaultConfig(__dirname);

// Enabled only by `npm run dev:tunnel`. Normal development and exports keep
// Expo's default server behavior.
if (process.env.STUDYBUDDY_DEV_API_PROXY === "1") {
  config.server.unstable_priorityMiddleware = [
    ...(config.server.unstable_priorityMiddleware ?? []),
    createDevApiProxy({ token: process.env.EXPO_PUBLIC_DEV_API_TOKEN }),
  ];
}

module.exports = config;
