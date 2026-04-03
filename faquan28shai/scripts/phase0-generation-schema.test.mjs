import assert from "node:assert/strict";

import { sceneInputSchemas } from "../src/data/scenes.ts";

const sceneIds = Object.keys(sceneInputSchemas).sort();

assert.deepEqual(sceneIds, ["agent-show", "good-review", "product-show"]);

assert.deepEqual(sceneInputSchemas["product-show"], {
  sceneId: "product-show",
  fields: [
    {
      id: "image",
      label: "\u4ea7\u54c1\u56fe\u7247",
      placeholder: "\u4e0a\u4f20\u4ea7\u54c1\u4e3b\u56fe",
      required: true,
      type: "image",
    },
    {
      id: "brandName",
      label: "\u54c1\u724c\u540d\u79f0",
      placeholder: "\u5982\uff1aGlow Lab",
      required: false,
      type: "text",
    },
    {
      id: "sellingPoints",
      label: "\u6838\u5fc3\u5356\u70b9",
      placeholder: "\u5982\uff1a\u8f7b\u8584\u3001\u7eed\u822a\u957f",
      required: false,
      type: "text",
    },
    {
      id: "contact",
      label: "\u8054\u7cfb\u65b9\u5f0f",
      placeholder: "\u5982\uff1a\u5fae\u4fe1 / \u7535\u8bdd / \u5730\u5740",
      required: false,
      type: "text",
    },
  ],
});

assert.deepEqual(sceneInputSchemas["agent-show"], {
  sceneId: "agent-show",
  fields: [
    {
      id: "image",
      label: "\u56e2\u961f\u804a\u5929\u622a\u56fe",
      placeholder: "\u4e0a\u4f20\u56e2\u961f\u804a\u5929\u622a\u56fe",
      required: true,
      type: "image",
    },
    {
      id: "brandName",
      label: "\u54c1\u724c\u540d\u79f0",
      placeholder: "\u5982\uff1aNorth Team",
      required: false,
      type: "text",
    },
    {
      id: "contact",
      label: "\u8054\u7cfb\u65b9\u5f0f",
      placeholder: "\u5982\uff1a\u5fae\u4fe1 / \u7535\u8bdd / \u5730\u5740",
      required: false,
      type: "text",
    },
  ],
});

assert.deepEqual(sceneInputSchemas["good-review"], {
  sceneId: "good-review",
  fields: [
    {
      id: "image",
      label: "\u63a8\u8350\u804a\u5929\u622a\u56fe",
      placeholder: "\u4e0a\u4f20\u63a8\u8350\u804a\u5929\u622a\u56fe",
      required: true,
      type: "image",
    },
    {
      id: "brandName",
      label: "\u54c1\u724c\u540d\u79f0",
      placeholder: "\u5982\uff1aMoly",
      required: false,
      type: "text",
    },
    {
      id: "contact",
      label: "\u8054\u7cfb\u65b9\u5f0f",
      placeholder: "\u5982\uff1a\u5fae\u4fe1 / \u7535\u8bdd / \u5730\u5740",
      required: false,
      type: "text",
    },
  ],
});

console.log("phase0 scene schema verification passed");
