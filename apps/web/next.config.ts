import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const config: NextConfig = {
  allowedDevOrigins: process.env.NEXT_PUBLIC_SITE_URL
    ? [new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname]
    : [],
  poweredByHeader: false,
  devIndicators: false,
  logging: { serverFunctions: false, incomingRequests: { ignore: [/^\/auth\/callback/] } },
};
export default withNextIntl(config);
