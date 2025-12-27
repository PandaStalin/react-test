import { useEffect, useMemo, useState } from "react";
import { tmdb, posterUrl } from "./tmdb";
import { loadRatings, setRating } from "./storage";
import "./styles.css";

function RatingStars({ value, onChange }) {
  // 1–10 buttons (simple + fast)
  return (
    <div className="ratingRow">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          className={`chip ${value === n ? "chipActive" : ""}`}
          onClick={() => onChange(n)}
          type="button"
        >
          {n}
        </button>
      ))}
      {value != null && (
        <button className="chip chipGhost" onClick={() => onChange(null)} type="button">
          Clear
        </button>
      )}
    </div>
  );
}

function Modal({ open, onClose, children }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button className="closeBtn" onClick={onClose} type="button">
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

function MovieCard({ movie, myRating, onOpen }) {
  const img = posterUrl(movie.poster_path);
  return (
    <button className="card" onClick={() => onOpen(movie)} type="button">
      <div className="poster">
        {img ? <img src={img} alt={movie.title} /> : <div className="posterFallback">No Poster</div>}
      </div>
      <div className="cardBody">
        <div className="cardTitle">{movie.title}</div>
        <div className="cardMeta">
          <span>{movie.release_date?.slice(0, 4) || "—"}</span>
          <span>•</span>
          <span>TMDB {movie.vote_average?.toFixed?.(1) ?? "—"}</span>
          {myRating != null && (
            <>
              <span>•</span>
              <span className="myRating">My {myRating}/10</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("browse"); // browse | rated
  const [movies, setMovies] = useState([]);
  const [status, setStatus] = useState({ loading: false, error: "" });
  const [ratings, setRatings] = useState(() => loadRatings());

  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailsStatus, setDetailsStatus] = useState({ loading: false, error: "" });

  const ratedIds = useMemo(() => new Set(Object.keys(ratings)), [ratings]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setStatus({ loading: true, error: "" });
      try {
        const data = query.trim()
          ? await tmdb.searchMovies(query.trim(), 1)
          : await tmdb.popular(1);

        if (!cancelled) setMovies(data.results || []);
      } catch (e) {
        if (!cancelled) setStatus({ loading: false, error: e.message || "Failed to load." });
        return;
      }
      if (!cancelled) setStatus({ loading: false, error: "" });
    }

    // small debounce to avoid spamming TMDB while typing
    const t = setTimeout(load, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  async function openMovie(movie) {
    setSelected(movie);
    setDetails(null);
    setDetailsStatus({ loading: true, error: "" });
    try {
      const data = await tmdb.movieDetails(movie.id);
      setDetails(data);
      setDetailsStatus({ loading: false, error: "" });
    } catch (e) {
      setDetailsStatus({ loading: false, error: e.message || "Failed to load details." });
    }
  }

  function updateRating(movieId, value) {
    const updated = setRating(String(movieId), value);
    setRatings(updated);
  }

  const shownMovies =
    mode === "rated" ? movies.filter((m) => ratedIds.has(String(m.id))) : movies;

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="logo">🎬</div>
          <div>
            <div className="brandName">TMDB Rater</div>
            <div className="brandSub">Search • Browse • Rate</div>
          </div>
        </div>

        <div className="controls">
          <input
            className="search"
            value={query}
            placeholder="Search movies..."
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="tabs">
            <button
              className={`tab ${mode === "browse" ? "tabActive" : ""}`}
              onClick={() => setMode("browse")}
              type="button"
            >
              Browse
            </button>
            <button
              className={`tab ${mode === "rated" ? "tabActive" : ""}`}
              onClick={() => setMode("rated")}
              type="button"
            >
              My Rated
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {status.error && <div className="error">{status.error}</div>}
        {status.loading && <div className="hint">Loading…</div>}

        {!status.loading && !status.error && (
          <>
            <div className="grid">
              {shownMovies.map((m) => (
                <MovieCard
                  key={m.id}
                  movie={m}
                  myRating={ratings[String(m.id)] ?? null}
                  onOpen={openMovie}
                />
              ))}
            </div>

            {shownMovies.length === 0 && (
              <div className="empty">
                {mode === "rated"
                  ? "No rated movies in this list. Rate something first 🙂"
                  : "No results. Try a different search."}
              </div>
            )}
          </>
        )}
      </main>

      <Modal open={!!selected} onClose={() => setSelected(null)}>
        {selected && (
          <div className="detail">
            <div className="detailTop">
              <div className="detailPoster">
                {posterUrl(selected.poster_path, "w500") ? (
                  <img src={posterUrl(selected.poster_path, "w500")} alt={selected.title} />
                ) : (
                  <div className="posterFallback">No Poster</div>
                )}
              </div>

              <div className="detailInfo">
                <h2 className="detailTitle">
                  {selected.title}{" "}
                  <span className="detailYear">{selected.release_date?.slice(0, 4) || ""}</span>
                </h2>

                <div className="detailMeta">
                  <span>TMDB {selected.vote_average?.toFixed?.(1) ?? "—"}</span>
                  <span>•</span>
                  <span>{selected.vote_count ?? "—"} votes</span>
                </div>

                <div className="section">
                  <div className="sectionTitle">Your rating</div>
                  <RatingStars
                    value={ratings[String(selected.id)] ?? null}
                    onChange={(v) => updateRating(selected.id, v)}
                  />
                </div>

                <div className="section">
                  <div className="sectionTitle">Overview</div>
                  <p className="overview">{selected.overview || "No overview available."}</p>
                </div>

                <div className="section">
                  <div className="sectionTitle">Extra</div>
                  {detailsStatus.loading && <div className="hint">Loading details…</div>}
                  {detailsStatus.error && <div className="error">{detailsStatus.error}</div>}
                  {details && (
                    <div className="extras">
                      <div>
                        <div className="kv">
                          <span>Runtime</span>
                          <span>{details.runtime ? `${details.runtime} min` : "—"}</span>
                        </div>
                        <div className="kv">
                          <span>Genres</span>
                          <span>
                            {details.genres?.length ? details.genres.map((g) => g.name).join(", ") : "—"}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="kv">
                          <span>Top Cast</span>
                          <span>
                            {details.credits?.cast?.length
                              ? details.credits.cast.slice(0, 5).map((c) => c.name).join(", ")
                              : "—"}
                          </span>
                        </div>
                        <div className="kv">
                          <span>Release</span>
                          <span>{details.release_date || selected.release_date || "—"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="smallPrint">
              Data from TMDB. Ratings stored locally in your browser.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
