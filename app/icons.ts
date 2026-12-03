import { addCollection } from "@iconify/react";
import collections from "./icons.json";

// Ship only the icons the app uses. No runtime calls to api.iconify.design.
for (const [prefix, icons] of Object.entries(collections)) {
  addCollection({
    prefix,
    icons,
    width: 24,
    height: 24,
  } as Parameters<typeof addCollection>[0]);
}
