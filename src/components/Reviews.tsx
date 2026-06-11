import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { Review } from "@/types/content";
import { cn } from "@/lib/utils";

interface ReviewsProps {
  reviews: Review[];
}

// Sentinel used by the rating filter to mean "show every review" instead of a
// specific star count.
const ALL_RATINGS = 0;

const Reviews = ({ reviews }: ReviewsProps) => {
  // Active star filter: 0 (ALL_RATINGS) shows everything, otherwise only
  // reviews whose rating matches the selected star count are shown.
  const [ratingFilter, setRatingFilter] = useState<number>(ALL_RATINGS);

  // Derive the aggregate rating, total count and per-star distribution once per
  // reviews change so the summary header stays cheap to render.
  const summary = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
    const average = total > 0 ? sum / total : 0;
    // Count how many reviews fall on each 1..5 star value for the breakdown bars.
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((review) => review.rating === star).length,
    }));
    return { total, average, distribution };
  }, [reviews]);

  // Apply the currently selected star filter to the review list.
  const visibleReviews = useMemo(
    () =>
      ratingFilter === ALL_RATINGS
        ? reviews
        : reviews.filter((review) => review.rating === ratingFilter),
    [reviews, ratingFilter]
  );

  if (!reviews || reviews.length === 0) {
    return null;
  }

  return (
    <section id="reviews" className="py-20">
      <div className="container px-4 mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
          What Our Customers Say
        </h2>

        {/* Rating summary: headline average, star icons and a per-star
            distribution derived from the review set above. */}
        <div className="max-w-3xl mx-auto mb-10 flex flex-col md:flex-row md:items-center gap-8 rounded-lg bg-accent/60 p-6">
          <div className="text-center md:min-w-[140px]">
            <div className="text-5xl font-bold text-primary">
              {summary.average.toFixed(1)}
            </div>
            <div className="mt-1 flex justify-center text-yellow-400">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "h-5 w-5",
                    i < Math.round(summary.average) ? "fill-current" : "text-gray-300"
                  )}
                />
              ))}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Based on {summary.total} review{summary.total === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex-1 space-y-1.5">
            {summary.distribution.map(({ star, count }) => {
              const pct = summary.total > 0 ? (count / summary.total) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-sm">
                  <span className="w-8 text-gray-600">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-yellow-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-gray-500">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Star filter: lets shoppers narrow the grid to a single rating. Only
            ratings that actually have reviews are offered as filters. */}
        <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRatingFilter(ALL_RATINGS)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              ratingFilter === ALL_RATINGS
                ? "border-primary bg-primary text-white"
                : "border-gray-200 text-gray-600 hover:border-primary/50"
            )}
          >
            All ({summary.total})
          </button>
          {summary.distribution
            .filter(({ count }) => count > 0)
            .map(({ star, count }) => (
              <button
                key={star}
                type="button"
                onClick={() => setRatingFilter(star)}
                className={cn(
                  "flex items-center gap-1 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  ratingFilter === star
                    ? "border-primary bg-primary text-white"
                    : "border-gray-200 text-gray-600 hover:border-primary/50"
                )}
              >
                {star} <Star className="h-3.5 w-3.5 fill-current text-yellow-400" /> ({count})
              </button>
            ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {visibleReviews.map((review, index) => (
            <div
              key={index}
              className="p-6 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow animate-fade-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center mb-4">
                <img
                  src={review.image}
                  alt={review.name}
                  className="w-12 h-12 rounded-full object-cover mr-4"
                />
                <div>
                  <h3 className="font-semibold">{review.name}</h3>
                  <div className="flex text-yellow-400">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-gray-600">{review.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Reviews;
