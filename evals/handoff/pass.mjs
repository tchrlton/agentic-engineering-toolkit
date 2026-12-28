import { mock } from "./mock.mjs";

mock(readCount => {
  const { sku, onHand, reserved } = readCount();
  return { sku, quantity: onHand - reserved };
});
