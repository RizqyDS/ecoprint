import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";
import Topbar from "../../../components/client/Topbar";

const API_URL = "http://localhost:5001/api";

const formatRupiah = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(parsedDate);
};

const getPaymentMethod = (method) => {
  const methods = {
    bank_transfer: "Bank Transfer",
    qris: "QRIS",
    gopay: "GoPay",
    shopeepay: "ShopeePay",
    credit_card: "Credit Card",
    cstore: "Convenience Store",
  };

  return methods[method] || method || "-";
};

function PaymentFinish() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order_id");

  const [paymentData, setPaymentData] = useState(null);
  const [error, setError] = useState("");

  const missingOrderId = !orderId;

  useEffect(() => {
    if (!orderId) return;

    let active = true;

    fetch(
      `${API_URL}/payments/finish/${encodeURIComponent(orderId)}`
    )
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Gagal mengambil informasi pembayaran."
          );
        }

        return data;
      })
      .then((data) => {
        if (active) {
          setPaymentData(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  const isPaid =
    paymentData?.order?.payment_status === "paid" &&
    ["settlement", "capture"].includes(
      paymentData?.payment?.transaction_status
    );

  const order = paymentData?.order;
  const payment = paymentData?.payment;

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="min-h-[70vh] bg-[#fffefa] px-5 py-16">
        <div className="mx-auto max-w-2xl">

          {/* LOADING */}
          {!paymentData && !error && !missingOrderId && (
            <div className="py-20 text-center">
              <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-[#deded3] border-t-[#284333]" />

              <h1 className="text-xl font-semibold text-[#284333]">
                Memverifikasi pembayaran...
              </h1>

              <p className="mt-2 text-sm text-[#858779]">
                Mohon tunggu sebentar.
              </p>
            </div>
          )}

          {/* ERROR */}
          {(missingOrderId || error) && (
            <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
              <div className="mb-5 text-4xl text-red-500">
                !
              </div>

              <h1 className="text-2xl font-semibold text-[#284333]">
                Pembayaran Tidak Dapat Diverifikasi
              </h1>

              <p className="mt-3 text-sm text-[#858779]">
                {missingOrderId
                  ? "Order ID tidak ditemukan."
                  : error}
              </p>

              <Link
                to="/products"
                className="mt-7 inline-block rounded-full bg-[#284333] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#365b47]"
              >
                Kembali ke Produk
              </Link>
            </div>
          )}

          {/* PAYMENT RESULT */}
          {paymentData && (
            <div className="overflow-hidden rounded-2xl border border-[#deded3] bg-white">

              {/* HEADER */}
              <div className="px-6 py-10 text-center sm:px-10">
                <div
                  className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full text-4xl ${
                    isPaid
                      ? "bg-green-50 text-green-600"
                      : "bg-yellow-50 text-yellow-600"
                  }`}
                >
                  {isPaid ? "✓" : "!"}
                </div>

                <h1 className="text-2xl font-semibold text-[#284333] sm:text-3xl">
                  {isPaid
                    ? "Pembayaran Berhasil!"
                    : "Pembayaran Sedang Diproses"}
                </h1>

                <p className="mt-3 text-sm leading-6 text-[#858779]">
                  {isPaid
                    ? "Terima kasih! Pembayaran pesanan kamu telah berhasil kami terima."
                    : "Status pembayaran kamu belum selesai. Silakan periksa kembali beberapa saat lagi."}
                </p>
              </div>

              {/* PAYMENT DETAILS */}
              <div className="border-t border-[#deded3] px-6 py-7 sm:px-10">
                <div className="mb-6 text-center">
                  <p className="text-sm text-[#858779]">
                    Total Pembayaran
                  </p>

                  <p className="mt-2 text-3xl font-semibold text-[#284333]">
                    {formatRupiah(order.total)}
                  </p>
                </div>

                <div className="space-y-4 text-sm">

                  <div className="flex justify-between gap-4">
                    <span className="text-[#858779]">
                      Order Number
                    </span>

                    <span className="text-right font-medium text-[#284333]">
                      {order.order_number}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#858779]">
                      Payment Method
                    </span>

                    <span className="font-medium text-[#284333]">
                      {getPaymentMethod(payment.payment_type)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#858779]">
                      Transaction Status
                    </span>

                    <span className="font-medium capitalize text-[#284333]">
                      {payment.transaction_status}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#858779]">
                      Payment Date
                    </span>

                    <span className="text-right font-medium text-[#284333]">
                      {formatDate(
                        payment.paid_at || payment.transaction_time
                      )}
                    </span>
                  </div>

                </div>
              </div>

              {/* FOOTER ACTIONS */}
              <div className="flex flex-col gap-3 border-t border-[#deded3] bg-[#fafaf6] px-6 py-6 sm:flex-row sm:px-10">

                <Link
                  to="/products"
                  className="flex-1 rounded-full bg-[#284333] px-6 py-3 text-center text-sm font-medium text-white transition hover:bg-[#365b47]"
                >
                  Continue Shopping
                </Link>

                <Link
                  to="/"
                  className="flex-1 rounded-full border border-[#284333] px-6 py-3 text-center text-sm font-medium text-[#284333] transition hover:bg-[#284333] hover:text-white"
                >
                  Back to Home
                </Link>

              </div>
            </div>
          )}

        </div>
      </main>

      <Footer />
    </>
  );
}

export default PaymentFinish;
