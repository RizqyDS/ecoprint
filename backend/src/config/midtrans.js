const midtransClient = require("midtrans-client");

const isProduction =
  process.env.MIDTRANS_IS_PRODUCTION === "true";

if (!process.env.MIDTRANS_SERVER_KEY) {
  throw new Error("MIDTRANS_SERVER_KEY is not configured.");
}

if (!process.env.MIDTRANS_CLIENT_KEY) {
  throw new Error("MIDTRANS_CLIENT_KEY is not configured.");
}

if (!process.env.MIDTRANS_SIGNATURE_KEY) {
  throw new Error("MIDTRANS_SIGNATURE_KEY is not configured.");
}

const snap = new midtransClient.Snap({
  isProduction,
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY,
});

console.log("MIDTRANS SDK CHECK:", {
  serverKeyPrefix: process.env.MIDTRANS_SERVER_KEY?.slice(0, 14),
  clientKeyPrefix: process.env.MIDTRANS_CLIENT_KEY?.slice(0, 14),
  production: isProduction,
});

const coreApi = new midtransClient.CoreApi({
  isProduction,
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY,
});

module.exports = {
  snap,
  coreApi,
  isProduction,
};
