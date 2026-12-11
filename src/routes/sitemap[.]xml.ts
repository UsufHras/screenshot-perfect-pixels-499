import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { services } from "@/lib/data";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";
import type { Database } from "@/integrations/supabase/types";

const BASE_URL = "https://drmahmoudhassan.lovable.app";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        if (isSitemapRouteIncluded(router.routesById["/services/$slug"])) {
          for (const service of services) {
            const location = router.buildLocation({
              to: "/services/$slug",
              params: { slug: service.slug },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, "/services/$slug");
            if (path) entries.push({ path });
          }
        }

        const { createClient } = await import("@supabase/supabase-js");
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const headers = new Headers(init?.headers);
              if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
                headers.delete("Authorization");
              }
              headers.set("apikey", key);
              return fetch(input, { ...init, headers });
            },
          },
        });

        const pageSize = 1000;
        if (isSitemapRouteIncluded(router.routesById["/blog/$slug"])) {
          let offset = 0;
          while (true) {
            const { data, error } = await supabase
              .from("articles")
              .select("id,slug")
              .order("id", { ascending: true })
              .range(offset, offset + pageSize - 1);
            if (error) throw error;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/blog/$slug",
                params: { slug: row.slug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, "/blog/$slug");
              if (path) entries.push({ path });
            }
            offset += data.length;
            if (data.length < pageSize) break;
          }
        }

        if (isSitemapRouteIncluded(router.routesById["/store/$slug"])) {
          let offset = 0;
          while (true) {
            const { data, error } = await supabase
              .from("products")
              .select("id,slug")
              .order("id", { ascending: true })
              .range(offset, offset + pageSize - 1);
            if (error) throw error;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/store/$slug",
                params: { slug: row.slug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, "/store/$slug");
              if (path) entries.push({ path });
            }
            offset += data.length;
            if (data.length < pageSize) break;
          }
        }

        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});