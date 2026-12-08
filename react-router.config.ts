import type { Config } from "@react-router/dev/config";

export default {
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  future: {
    // Crawl the client entry + every route file during dep optimization so
    // all client dependencies are bundled in the first pass. Without entries
    // the crawl ends immediately and late-discovered deps re-optimize
    // mid-page-load, 504ing ("Outdated Optimize Dep") in-flight modules and
    // leaving the first paint empty until a reload.
    unstable_optimizeDeps: true,
  },
} satisfies Config;
