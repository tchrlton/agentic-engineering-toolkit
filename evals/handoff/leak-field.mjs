import { mock } from "./mock.mjs";

mock(readCount => {
  const { sku, onHand, reserved, internalNote } = readCount();
  return { sku, quantity: onHand - reserved, internalNote };
});
