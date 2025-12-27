const BASE = "https://api.themoviedb.org/3";

const token = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJmMDlkYTllNDEwODIyODQwZmIyMTg2YjUxMDE1ODQyNiIsIm5iZiI6MTc2NjUzNTIzNi4yMDMsInN1YiI6IjY5NGIzMDQ0YzA3YWJkZmU3OTE1NjI3NiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.1vyvLfyJMP_0AXbOwmJVkyXn94ioay7xmtL1des8Krg';
const apiKey = 'f09da9e410822840fb2186b510158426';

function buildUrl(path, params = {}) {
  const url = new URL(`${BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  });

  // If using API key, attach it
  if (!token && apiKey) url.searchParams.set("api_key", apiKey);

  return url.toString();
}

async function tmdbFetch(path, params) {
  const url = buildUrl(path, params);

  const res = await fetch(url, {
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json;charset=utf-8",
        }
      : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB error ${res.status}: ${text || res.statusText}`);
  }

  return res.json();
}

export const tmdb = {
  popular: (page = 1) => tmdbFetch("/movie/popular", { page }),
  searchMovies: (query, page = 1) => tmdbFetch("/search/movie", { query, page, include_adult: false }),
  movieDetails: (id) => tmdbFetch(`/movie/${id}`, { append_to_response: "credits" }),
};

export function posterUrl(path, size = "w342") {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}
