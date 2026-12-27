import assert from "node:assert/strict";
import { publicProject } from "../../server/public-project.mjs";

export const publicSnapshot = (source) => {
  const projects = source.projects
    .filter((item) => item.published === true)
    .map((item) => {
      assert.ok(
        item.imageId === null || item.imageId === undefined,
        "Publish media explicitly before exporting"
      );
      return publicProject(item);
    })
    .sort((a, b) => a.order - b.order);
  return { projects };
};
