(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

import app from "./app";

export default app;
