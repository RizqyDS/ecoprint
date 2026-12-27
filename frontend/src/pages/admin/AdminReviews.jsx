import { useCallback, useEffect, useMemo, useState } from "react";

import {
  FiStar,
  FiSearch,
  FiCheck,
  FiX,
  FiRefreshCw,
  FiMessageSquare,
  FiClock,
  FiCheckCircle,
  FiXCircle,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

const API_URL = "http://localhost:5001/api";

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  switch (status) {
    case "approved":
      return "bg-green-100 text-green-800";

    case "rejected":
      return "bg-red-100 text-red-700";

    case "pending":
    default:
      return "bg-amber-100 text-amber-800";
  }
};

const getStatusLabel = (status) => {
  switch (status) {
    case "approved":
      return "Approved";

    case "rejected":
      return "Rejected";

    default:
      return "Pending";
  }
};

function RatingStars({ rating }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <FiStar
          key={star}
          size={15}
          className={
            star <= Number(rating)
              ? "fill-[#b58a45] text-[#b58a45]"
              : "text-gray-300"
          }
        />
      ))}

      <span className="text-xs text-gray-500 ml-1">({rating}/5)</span>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500 tracking-wide">{title}</p>

          <h3 className="text-3xl font-primary text-[#284333] mt-3">{value}</h3>

          <p className="text-xs text-gray-400 mt-2">{description}</p>
        </div>

        <div className="w-11 h-11 rounded-full bg-[#284333]/5 flex items-center justify-center text-[#284333]">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [updatingId, setUpdatingId] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);

  // Fetch all reviews
  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("arkaz-token");

      if (!token) {
        setError("Authentication required. Please log in again.");
        setReviews([]);
        return;
      }

      const response = await fetch(`${API_URL}/reviews/admin/all`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch reviews.");
      }

      setReviews(data.reviews || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReviews();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchReviews]);

  // Review statistics
  const statistics = useMemo(() => {
    return {
      total: reviews.length,
      pending: reviews.filter((review) => review.status === "pending").length,
      approved: reviews.filter((review) => review.status === "approved").length,
      rejected: reviews.filter((review) => review.status === "rejected").length,
    };
  }, [reviews]);

  // Search and status filtering
  const filteredReviews = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesStatus =
        statusFilter === "all" || review.status === statusFilter;

      const matchesSearch =
        !keyword ||
        (review.customer_name || "").toLowerCase().includes(keyword) ||
        (review.customer_email || "").toLowerCase().includes(keyword) ||
        (review.product_name || "").toLowerCase().includes(keyword) ||
        (review.comment || "").toLowerCase().includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [reviews, search, statusFilter]);

  // Update review moderation status
  const handleUpdateStatus = async (reviewId, newStatus) => {
    const statusLabel = getStatusLabel(newStatus);

    const confirmed = window.confirm(
      `Are you sure you want to change this review status to ${statusLabel}?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(reviewId);
      setError("");
      setMessage("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_URL}/reviews/admin/${reviewId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update review status.");
      }

      setReviews((previousReviews) =>
        previousReviews.map((review) =>
          String(review.id) === String(reviewId)
            ? {
                ...review,
                status: data.review?.status || newStatus,
                updated_at: data.review?.updated_at || review.updated_at,
              }
            : review,
        ),
      );

      setSelectedReview((previousReview) =>
        previousReview && String(previousReview.id) === String(reviewId)
          ? {
              ...previousReview,
              status: data.review?.status || newStatus,
            }
          : previousReview,
      );

      setMessage(`Review successfully updated to ${statusLabel}.`);
    } catch (err) {
      setError(err.message || "Unable to update review status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* PAGE HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs tracking-widest text-gray-400 mb-2">
              CUSTOMER FEEDBACK
            </p>

            <h1 className="text-3xl font-primary text-[#284333]">
              Product Reviews
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Manage and moderate customer product reviews.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReviews}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-5 py-3 bg-[#284333] text-white text-xs tracking-wider hover:bg-[#365b47] transition disabled:opacity-50"
          >
            <FiRefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 text-green-800 text-sm">
            <FiCheckCircle size={18} />
            {message}
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 text-sm">
            <FiXCircle size={18} />
            {error}
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="TOTAL REVIEWS"
            value={statistics.total}
            icon={FiMessageSquare}
            description="All customer reviews"
          />

          <StatCard
            title="PENDING"
            value={statistics.pending}
            icon={FiClock}
            description="Waiting for moderation"
          />

          <StatCard
            title="APPROVED"
            value={statistics.approved}
            icon={FiCheckCircle}
            description="Visible to customers"
          />

          <StatCard
            title="REJECTED"
            value={statistics.rejected}
            icon={FiXCircle}
            description="Not visible to customers"
          />
        </div>

        {/* FILTERS */}
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* SEARCH */}
            <div className="relative flex-1">
              <FiSearch
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customer, email, product, or comment..."
                className="w-full border border-gray-200 pl-11 pr-4 py-3 text-sm outline-none focus:border-[#284333]"
              />
            </div>

            {/* STATUS FILTER */}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full lg:w-52 border border-gray-200 px-4 py-3 text-sm text-gray-600 outline-none focus:border-[#284333] bg-white"
            >
              <option value="all">All Reviews</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
            <p className="text-xs text-gray-400">
              Showing {filteredReviews.length} of {reviews.length} reviews
            </p>

            {(search || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
                className="text-xs text-[#284333] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* REVIEWS TABLE */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-5 py-5 border-b border-gray-100">
            <h2 className="text-xl font-primary text-[#284333]">
              Customer Reviews
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Review submissions and moderation controls.
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center">
              <div className="w-8 h-8 border-2 border-gray-200 border-t-[#284333] rounded-full animate-spin mx-auto mb-4" />

              <p className="text-sm text-gray-500">Loading reviews...</p>
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="py-20 px-5 text-center">
              <FiMessageSquare
                size={35}
                className="mx-auto text-gray-300 mb-4"
              />

              <h3 className="text-lg font-primary text-[#284333]">
                No Reviews Found
              </h3>

              <p className="text-sm text-gray-400 mt-2">
                No reviews match your current search or filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-[#f8f8f4]">
                  <tr className="text-[11px] tracking-wider text-gray-500">
                    <th className="px-5 py-4 font-medium">CUSTOMER</th>
                    <th className="px-5 py-4 font-medium">PRODUCT</th>
                    <th className="px-5 py-4 font-medium">RATING</th>
                    <th className="px-5 py-4 font-medium">STATUS</th>
                    <th className="px-5 py-4 font-medium">DATE</th>
                    <th className="px-5 py-4 font-medium">ACTION</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredReviews.map((review) => (
                    <tr
                      key={review.id}
                      className="hover:bg-[#fafaf8] transition"
                    >
                      {/* CUSTOMER */}
                      <td className="px-5 py-5">
                        <p className="text-sm font-medium text-[#284333]">
                          {review.customer_name || "Customer"}
                        </p>

                        <p className="text-xs text-gray-400 mt-1">
                          {review.customer_email || "-"}
                        </p>
                      </td>

                      {/* PRODUCT */}
                      <td className="px-5 py-5">
                        <p className="text-sm text-gray-700">
                          {review.product_name || "Product"}
                        </p>
                      </td>

                      {/* RATING */}
                      <td className="px-5 py-5">
                        <RatingStars rating={review.rating} />
                      </td>

                      {/* STATUS */}
                      <td className="px-5 py-5">
                        <span
                          className={`inline-flex px-3 py-1.5 rounded-full text-[10px] tracking-wide uppercase ${getStatusStyle(
                            review.status,
                          )}`}
                        >
                          {getStatusLabel(review.status)}
                        </span>
                      </td>

                      {/* DATE */}
                      <td className="px-5 py-5">
                        <p className="text-xs text-gray-500">
                          {formatDate(review.created_at)}
                        </p>
                      </td>

                      {/* ACTION */}
                      <td className="px-5 py-5">
                        <button
                          type="button"
                          onClick={() => setSelectedReview(review)}
                          className="px-4 py-2 border border-[#284333]/20 text-[#284333] text-xs hover:bg-[#284333] hover:text-white transition"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* REVIEW DETAIL MODAL */}
        {selectedReview && (
          <div
            className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
            onClick={() => setSelectedReview(null)}
          >
            <div
              className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div>
                  <p className="text-[10px] tracking-widest text-gray-400">
                    REVIEW DETAILS
                  </p>

                  <h2 className="text-xl font-primary text-[#284333] mt-1">
                    Customer Review
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedReview(null)}
                  className="w-9 h-9 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-full transition"
                  aria-label="Close modal"
                >
                  <FiX size={20} />
                </button>
              </div>

              {/* MODAL CONTENT */}
              <div className="p-6 space-y-6">
                {/* CUSTOMER */}
                <div>
                  <p className="text-[10px] tracking-widest text-gray-400 mb-2">
                    CUSTOMER
                  </p>

                  <p className="text-sm font-medium text-[#284333]">
                    {selectedReview.customer_name || "Customer"}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {selectedReview.customer_email || "-"}
                  </p>
                </div>

                <div className="border-t border-gray-100" />

                {/* PRODUCT */}
                <div>
                  <p className="text-[10px] tracking-widest text-gray-400 mb-2">
                    PRODUCT
                  </p>

                  <p className="text-sm text-[#284333]">
                    {selectedReview.product_name || "Product"}
                  </p>
                </div>

                <div className="border-t border-gray-100" />

                {/* RATING */}
                <div>
                  <p className="text-[10px] tracking-widest text-gray-400 mb-3">
                    RATING
                  </p>

                  <RatingStars rating={selectedReview.rating} />
                </div>

                <div className="border-t border-gray-100" />

                {/* COMMENT */}
                <div>
                  <p className="text-[10px] tracking-widest text-gray-400 mb-3">
                    CUSTOMER COMMENT
                  </p>

                  <div className="bg-[#f8f8f4] p-5">
                    <p className="text-sm text-gray-600 leading-7 whitespace-pre-line break-words">
                      {selectedReview.comment || "No written comment."}
                    </p>
                  </div>
                </div>

                {/* DATE AND STATUS */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] tracking-widest text-gray-400 mb-2">
                      SUBMITTED ON
                    </p>

                    <p className="text-xs text-gray-600">
                      {formatDate(selectedReview.created_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] tracking-widest text-gray-400 mb-2">
                      CURRENT STATUS
                    </p>

                    <span
                      className={`inline-flex px-3 py-1.5 rounded-full text-[10px] uppercase ${getStatusStyle(
                        selectedReview.status,
                      )}`}
                    >
                      {getStatusLabel(selectedReview.status)}
                    </span>
                  </div>
                </div>
              </div>

              {/* MODERATION ACTIONS */}
              <div className="p-6 border-t border-gray-100 bg-[#fafaf8]">
                <p className="text-xs text-gray-500 mb-4">
                  Update the moderation status of this review.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateStatus(selectedReview.id, "approved")
                    }
                    disabled={
                      updatingId === selectedReview.id ||
                      selectedReview.status === "approved"
                    }
                    className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 bg-[#284333] text-white text-xs hover:bg-[#365b47] transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <FiCheck size={15} />
                    {updatingId === selectedReview.id
                      ? "Updating..."
                      : "Approve"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateStatus(selectedReview.id, "rejected")
                    }
                    disabled={
                      updatingId === selectedReview.id ||
                      selectedReview.status === "rejected"
                    }
                    className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-3 border border-red-200 text-red-600 text-xs hover:bg-red-600 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <FiX size={15} />
                    Reject
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateStatus(selectedReview.id, "pending")
                    }
                    disabled={
                      updatingId === selectedReview.id ||
                      selectedReview.status === "pending"
                    }
                    className="flex-1 min-w-[120px] px-4 py-3 border border-gray-200 text-gray-600 text-xs hover:bg-gray-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Set Pending
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
