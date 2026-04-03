import assert from "node:assert/strict";

let generationClientModule = null;
let singleFlightModule = null;

try {
  generationClientModule = await import("../src/components/create/generationClient.ts");
} catch {
  generationClientModule = null;
}

try {
  singleFlightModule = await import("../src/lib/singleFlight.ts");
} catch {
  singleFlightModule = null;
}

assert.equal(
  typeof generationClientModule?.requestPosterGeneration,
  "function",
  "requestPosterGeneration should be exported.",
);
assert.equal(
  typeof singleFlightModule?.createSingleFlight,
  "function",
  "createSingleFlight should be exported.",
);

const { requestPosterGeneration } = generationClientModule;
const { createSingleFlight } = singleFlightModule;

if (typeof globalThis.btoa !== "function") {
  globalThis.btoa = (value) => Buffer.from(value, "binary").toString("base64");
}

const input = {
  sceneId: "product-show",
  templateId: "product-show-01",
  image: new File(["hello"], "hello.txt", { type: "text/plain" }),
  style: "professional",
};

await assert.rejects(
  () =>
    requestPosterGeneration(async () => {
      throw new TypeError("Failed to fetch");
    }, input),
  /网络.*重试|网络.*检查/,
);

let invocationCount = 0;
const run = createSingleFlight(async () => {
  invocationCount += 1;
  await new Promise((resolve) => setTimeout(resolve, 10));
  return invocationCount;
});

const [first, second] = await Promise.all([run(), run()]);
assert.equal(invocationCount, 1);
assert.equal(first, 1);
assert.equal(second, 1);

const third = await run();
assert.equal(invocationCount, 2);
assert.equal(third, 2);

let failureCount = 0;
const failThenRecover = createSingleFlight(async () => {
  failureCount += 1;
  if (failureCount === 1) {
    throw new Error("boom");
  }

  return "ok";
});

await assert.rejects(() => failThenRecover(), /boom/);
assert.equal(await failThenRecover(), "ok");
assert.equal(failureCount, 2);

console.log("phase 6.2 resilience verification passed");
