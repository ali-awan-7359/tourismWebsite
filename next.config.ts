import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// `next dev` refuses its scripts to other devices unless their route in is
// listed. These are this computer's own addresses, so a phone on the same Wi-Fi
// can open the site. It has no effect on the built site.
const ownAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((address) => address?.family === "IPv4" && !address.internal)
  .map((address) => address!.address);

const nextConfig: NextConfig = {
  reactCompiler: true,
  allowedDevOrigins: ownAddresses,
};

export default nextConfig;
