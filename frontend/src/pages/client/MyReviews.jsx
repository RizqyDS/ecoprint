import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  FiArrowLeft,
  FiEdit2,
  FiTrash2,
  FiStar,
  FiPackage,
  FiX,
  FiCheck,
} from "react-icons/fi";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import Topbar from "../../components/client/Topbar";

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
      return "bg-green-700/10 text-green-800";

    case "rejected":
      return "bg-red-500/10 text-red-600";

    case "pending":
    default:
      return "bg-amber-500/10 text-amber-700";
  }
};

const getStatusLabel = (status) => {
  switch (status) {
    case "approved":
      return "Approved";

    case "rejected":
      return "Rejected";

    case "pending":
    default:
      return "Pending Review";
  }
};

function StarRating({ rating, interactive = false, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          aria-label={`Rate ${star} stars`}
          className={
            interactive
              ? "cursor-pointer transition hover:scale-110"
              : "cursor-default"
          }
        >
          <FiStar
            size={interactive ? 23 : 15}
            className={
              star <= rating
                ? "fill-[#b58a45] text-[#b58a45]"
                : "text-secondary/20"
            }
          />
        </button>
      ))}
    </div>
  );
}

export default function MyReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editedRating, setEditedRating] = useState(5);
  const [editedComment, setEditedComment] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);

  const fetchMyReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("arkaz-token");

      if (!token) {
        setError("Please log in to view your reviews.");
        setReviews([]);
        return;
      }

      const response = await fetch(`${API_URL}/reviews/my-reviews`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your reviews.");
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
      fetchMyReviews();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchMyReviews]);

  // Start editing review
  const handleStartEdit = (review) => {
    setEditingReviewId(review.id);
    setEditedRating(Number(review.rating) || 5);
    setEditedComment(review.comment || "");
    setMessage("");
    setError("");
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingReviewId(null);
    setEditedRating(5);
    setEditedComment("");
    setError("");
  };

  // Update review
  const handleUpdateReview = async (event, reviewId) => {
    event.preventDefault();

    if (!editedRating || editedRating < 1 || editedRating > 5) {
      setError("Please select a rating between 1 and 5.");
      return;
    }

    if (editedComment.length > 2000) {
      setError("Your review must not exceed 2000 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_URL}/reviews/${reviewId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: editedRating,
          comment: editedComment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update your review.");
      }

      setReviews((previousReviews) =>
        previousReviews.map((review) =>
          String(review.id) === String(reviewId)
            ? {
                ...review,
                ...(data.review || {}),
                rating: editedRating,
                comment: editedComment.trim(),
                status: data.review?.status || "pending",
              }
            : review,
        ),
      );

      setEditingReviewId(null);
      setEditedRating(5);
      setEditedComment("");

      setMessage("Your review has been updated and submitted for moderation.");
    } catch (err) {
      setError(err.message || "Unable to update your review.");
    } finally {
      setSaving(false);
    }
  };

  // Delete review
  const handleDeleteReview = async (reviewId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?",
    );

    if (!confirmed) return;

    try {
      setDeletingReviewId(reviewId);
      setError("");
      setMessage("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_URL}/reviews/${reviewId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete your review.");
      }

      setReviews((previousReviews) =>
        previousReviews.filter(
          (review) => String(review.id) !== String(reviewId),
        ),
      );

      if (String(editingReviewId) === String(reviewId)) {
        handleCancelEdit();
      }

      setMessage("Your review has been deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete your review.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-background min-h-[70vh] py-16 md:py-24">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          {/* PAGE HEADING */}
          <div className="mb-10">
            <Link
              to="/account"
              className="inline-flex items-center gap-2 text-xs text-secondary/60 hover:text-secondary transition mb-8"
            >
              <FiArrowLeft size={15} />
              Back to My Account
            </Link>

            <p className="text-xs tracking-widest text-secondary mb-4">
              YOUR FEEDBACK
            </p>

            <h1 className="text-4xl md:text-5xl font-primary text-secondary">
              My Reviews
            </h1>

            <p className="text-sm text-secondary/70 mt-4 leading-7">
              Manage your product reviews and see their moderation status.
            </p>
          </div>

          {/* REVIEW SUMMARY */}
          <div className="border border-secondary/20 p-6 mb-8 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs tracking-widest text-secondary/50">
                TOTAL REVIEWS
              </p>

              <p className="text-3xl font-primary text-secondary mt-2">
                {reviews.length}
              </p>
            </div>

            <div className="w-12 h-12 rounded-full bg-secondary/5 flex items-center justify-center text-secondary">
              <FiStar size={23} />
            </div>
          </div>

          {/* SUCCESS MESSAGE */}
          {message && (
            <div className="mb-6 p-4 border border-green-700/20 bg-green-700/5 text-green-800 text-sm flex items-start gap-3">
              <FiCheck size={18} className="shrink-0 mt-0.5" />
              <p>{message}</p>
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-6 p-4 border border-red-500/20 bg-red-500/5 text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="py-20 text-center">
              <div className="w-8 h-8 border-2 border-secondary/20 border-t-secondary rounded-full animate-spin mx-auto mb-4" />

              <p className="text-sm text-secondary/60">
                Loading your reviews...
              </p>
            </div>
          ) : reviews.length === 0 ? (
            /* EMPTY STATE */
            <div className="border border-secondary/20 p-10 md:p-16 text-center">
              <div className="w-16 h-16 rounded-full bg-secondary/5 flex items-center justify-center mx-auto mb-6 text-secondary">
                <FiStar size={27} />
              </div>

              <h2 className="text-2xl font-primary text-secondary">
                No Reviews Yet
              </h2>

              <p className="text-sm text-secondary/60 leading-7 max-w-md mx-auto mt-3">
                You haven't submitted any product reviews yet. Share your
                experience after completing a purchase.
              </p>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 mt-7 px-6 py-3 bg-secondary text-background text-xs tracking-wider hover:bg-secondary/90 transition"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            /* REVIEW LIST */
            <div className="space-y-6">
              {reviews.map((review) => {
                const isEditing = String(editingReviewId) === String(review.id);

                return (
                  <article
                    key={review.id}
                    className="border border-secondary/20 p-5 md:p-7"
                  >
                    {/* PRODUCT INFORMATION */}
                    <div className="flex flex-col sm:flex-row gap-5">
                      <Link
                        to={`/products/${review.product_id}`}
                        className="w-full sm:w-28 h-48 sm:h-28 shrink-0 bg-secondary/5 overflow-hidden"
                      >
                        {review.product_image ? (
                          <img
                            src={review.product_image}
                            alt={review.product_name || "Product"}
                            className="w-full h-full object-cover hover:scale-105 transition duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-secondary/30">
                            <FiPackage size={30} />
                          </div>
                        )}
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div>
                            <Link
                              to={`/products/${review.product_id}`}
                              className="text-xl font-primary text-secondary hover:opacity-70 transition"
                            >
                              {review.product_name || "Product"}
                            </Link>

                            <p className="text-xs text-secondary/50 mt-2">
                              Reviewed on {formatDate(review.created_at)}
                            </p>
                          </div>

                          <span
                            className={`inline-flex w-fit px-3 py-2 text-[10px] tracking-wider uppercase ${getStatusStyle(
                              review.status,
                            )}`}
                          >
                            {getStatusLabel(review.status)}
                          </span>
                        </div>

                        <div className="mt-4">
                          <StarRating rating={Number(review.rating) || 0} />
                        </div>

                        {!isEditing && (
                          <p className="text-sm text-secondary/70 leading-7 mt-4 whitespace-pre-line break-words">
                            {review.comment || "No written comment."}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* EDIT FORM */}
                    {isEditing && (
                      <form
                        onSubmit={(event) =>
                          handleUpdateReview(event, review.id)
                        }
                        className="mt-7 pt-6 border-t border-secondary/10"
                      >
                        <h3 className="text-lg font-primary text-secondary mb-4">
                          Edit Your Review
                        </h3>

                        <label className="block text-xs text-secondary/60 mb-3">
                          YOUR RATING
                        </label>

                        <StarRating
                          rating={editedRating}
                          interactive
                          onChange={setEditedRating}
                        />

                        <div className="mt-6">
                          <label className="block text-xs text-secondary/60 mb-2">
                            YOUR COMMENT
                          </label>

                          <textarea
                            value={editedComment}
                            onChange={(event) =>
                              setEditedComment(event.target.value)
                            }
                            rows={5}
                            maxLength={2000}
                            disabled={saving}
                            placeholder="Share your experience with this product..."
                            className="w-full border border-secondary/30 bg-transparent px-4 py-3 text-sm text-secondary outline-none focus:border-secondary resize-y"
                          />

                          <p className="text-[11px] text-secondary/40 text-right mt-2">
                            {editedComment.length}/2000 characters
                          </p>
                        </div>

                        <p className="text-xs text-amber-700 mt-3 leading-6">
                          After editing, your review will be submitted again for
                          admin moderation.
                        </p>

                        <div className="flex flex-wrap gap-3 mt-5">
                          <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 px-5 py-3 bg-secondary text-background text-xs tracking-wider hover:bg-secondary/90 transition disabled:opacity-50"
                          >
                            <FiCheck size={15} />
                            {saving ? "Saving..." : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={saving}
                            className="flex items-center gap-2 px-5 py-3 border border-secondary/20 text-secondary text-xs tracking-wider hover:bg-secondary hover:text-background transition disabled:opacity-50"
                          >
                            <FiX size={15} />
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    {/* ACTIONS */}
                    {!isEditing && (
                      <div className="flex flex-wrap gap-3 mt-6 pt-5 border-t border-secondary/10">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(review)}
                          disabled={deletingReviewId === review.id}
                          className="flex items-center gap-2 px-4 py-2 border border-secondary/20 text-secondary text-xs hover:bg-secondary hover:text-background transition disabled:opacity-50"
                        >
                          <FiEdit2 size={14} />
                          Edit Review
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteReview(review.id)}
                          disabled={deletingReviewId === review.id}
                          className="flex items-center gap-2 px-4 py-2 border border-red-500/20 text-red-600 text-xs hover:bg-red-600 hover:text-white transition disabled:opacity-50"
                        >
                          <FiTrash2 size={14} />
                          {deletingReviewId === review.id
                            ? "Deleting..."
                            : "Delete Review"}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* BACK TO ACCOUNT */}
          <div className="mt-10">
            <Link
              to="/account"
              className="inline-flex items-center gap-2 text-xs text-secondary/60 hover:text-secondary transition"
            >
              <FiArrowLeft size={15} />
              Back to My Account
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
