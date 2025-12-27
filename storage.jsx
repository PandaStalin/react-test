const KEY = "tmdb_ratings_v1";

export function loadRatings() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function saveRatings(ratings) {
  localStorage.setItem(KEY, JSON.stringify(ratings));
}

export function setRating(movieId, rating) {
  const ratings = loadRatings();
  if (rating == null) {
    delete ratings[movieId];
  } else {
    ratings[movieId] = rating;
  }
  saveRatings(ratings);
  return ratings;
}
