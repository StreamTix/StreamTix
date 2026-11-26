// ==========================================
// STREAMTIX ENGINE - TMDB + MULTI-SERVER
// ==========================================

// 1. PASTE YOUR FREE TMDB API KEY BELOW (Get one free at themoviedb.org/settings/api)
const TMDB_API_KEY = "YOUR_TMDB_API_KEY_HERE";
const TMDB_BASE = "https://api.themoviedb.org/3"; 
const IMG_POSTER = "https://image.tmdb.org/t/p/w500";
const IMG_BACKDROP = "https://image.tmdb.org/t/p/original";

// 2. THIRD-PARTY EMBED SERVERS (Automatically passes TMDB ID, Season & Episode)
const EMBED_SERVERS = [
  {
    name: "VidSrc.cc",
    movie: (id) => `https://vidsrc.cc/v2/embed/movie/${id}`,
    tv: (id, s, e) => `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}`
  },
  {
    name: "VidSrc.xyz",
    movie: (id) => `https://vidsrc.xyz/embed/movie/${id}`,
    tv: (id, s, e) => `https://vidsrc.xyz/embed/tv/${id}/${s}-${e}`
  },
  {
    name: "Embed.su",
    movie: (id) => `https://embed.su/embed/movie/${id}`,
    tv: (id, s, e) => `https://embed.su/embed/tv/${id}/${s}/${e}`
  },
  {
    name: "MultiEmbed",
    movie: (id) => `https://multiembed.mov/?video_id=${id}&tmdb=1`,
    tv: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}`
  },
  {
    name: "AutoEmbed",
    movie: (id) => `https://player.autoembed.cc/embed/movie/${id}`,
    tv: (id, s, e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}`
  },
  {
    name: "2Embed",
    movie: (id) => `https://www.2embed.cc/embed/${id}`,
    tv: (id, s, e) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`
  },
  {
    name: "MoviesAPI",
    movie: (id) => `https://moviesapi.club/movie/${id}`,
    tv: (id, s, e) => `https://moviesapi.club/tv/${id}-${s}-${e}`
  },
  {
    name: "NontonGo",
    movie: (id) => `https://www.nontongo.win/embed/movie/${id}`,
    tv: (id, s, e) => `https://www.nontongo.win/embed/tv/${id}/${s}/${e}`
  }
];

let currentMedia = null;
let currentServerIndex = 0;

// Fallback demo items in case API key isn't entered yet
const DEMO_ITEMS = [
  {
    id: 950387,
    media_type: "movie",
    title: "A Minecraft Movie",
    release_date: "2025-04-04",
    vote_average: 7.4,
    poster_path: "/yFHHfHcUgGAxziP1C3lLt0q2T4s.jpg",
    backdrop_path: "/2Nti3gYAX513wvhp8IiLL6ZDyOm.jpg",
    overview: "Four misfits find themselves struggling with ordinary problems when they are suddenly pulled through a mysterious portal into the Overworld."
  },
  {
    id: 533535,
    media_type: "movie",
    title: "Deadpool & Wolverine",
    release_date: "2024-07-24",
    vote_average: 7.7,
    poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdrop_path: "/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg",
    overview: "A listless Wade Wilson toils away in civilian life with his days as the morally flexible mercenary, Deadpool, behind him."
  }
];

async function fetchTMDB(endpoint) {
  if (!TMDB_API_KEY || TMDB_API_KEY === "YOUR_TMDB_API_KEY_HERE") {
    return { results: DEMO_ITEMS };
  }
  const separator = endpoint.includes("?") ? "&" : "?";
  const res = await fetch(`${TMDB_BASE}${endpoint}${separator}api_key=${TMDB_API_KEY}`);
  return await res.json();
}

function createCard(item) {
  const type = item.media_type || (item.first_air_date ? "tv" : "movie");
  const title = item.title || item.name || "Untitled";
  const date = item.release_date || item.first_air_date || "";
  const year = date ? date.split("-")[0] : "2026";
  const rating = item.vote_average ? item.vote_average.toFixed(1) : "NR";
  const poster = item.poster_path
    ? `${IMG_POSTER}${item.poster_path}`
    : "https://via.placeholder.com/300x450/1a1a1f/9ca3af?text=No+Poster";

  const safeData = encodeURIComponent(JSON.stringify({ ...item, media_type: type }));

  return `
    <div class="card" onclick="openWatch('${safeData}')">
      <div class="poster-wrap">
        <span class="rating-pill">★ ${rating}</span>
        <img src="${poster}" alt="${title}" loading="lazy" />
      </div>
      <div class="card-meta">
        <span>${type.toUpperCase()}</span>
        <span>${year}</span>
      </div>
      <div class="card-title">${title}</div>
    </div>
  `;
}

// ==========================================
// HOME INITIALIZATION
// ==========================================
async function initHome() {
  renderSavedRows();

  const [trendingMovies, trendingTV, topRated] = await Promise.all([
    fetchTMDB("/trending/movie/week"),
    fetchTMDB("/trending/tv/week"),
    fetchTMDB("/movie/top_rated")
  ]);

  const movies = trendingMovies.results || [];
  const shows = trendingTV.results || [];
  const top = topRated.results || [];

  // Hero Banner
  if (movies.length > 0) {
    const hero = movies[0];
    const backdrop = hero.backdrop_path ? `${IMG_BACKDROP}${hero.backdrop_path}` : "";
    document.getElementById("heroBanner").style.backgroundImage = `url('${backdrop}')`;
    document.getElementById("heroTitle").innerText = hero.title || hero.name;
    document.getElementById("heroDesc").innerText = hero.overview || "";
    document.getElementById("heroMeta").innerHTML = `
      <span class="meta-pill">★ ${(hero.vote_average || 0).toFixed(1)}</span>
      <span class="meta-pill">${(hero.release_date || "2026").split("-")[0]}</span>
      <span class="meta-pill">MOVIE</span>
    `;
    const safeHero = encodeURIComponent(JSON.stringify({ ...hero, media_type: "movie" }));
    document.getElementById("heroPlayBtn").onclick = () => openWatch(safeHero);
    document.getElementById("heroWatchlistBtn").onclick = () => toggleWatchlist({ ...hero, media_type: "movie" });
  }

  // Top 10 Numbered Row
  document.getElementById("top10Row").innerHTML = movies.slice(0, 10).map((m, idx) => `
    <div class="top10-item">
      <div class="rank-num">${idx + 1}</div>
      ${createCard({ ...m, media_type: "movie" })}
    </div>
  `).join("");

  // Trending Shows
  document.getElementById("trendingShowsRow").innerHTML = shows.map(s => createCard({ ...s, media_type: "tv" })).join("");

  // Top Rated Movies
  document.getElementById("topRatedRow").innerHTML = top.map(m => createCard({ ...m, media_type: "movie" })).join("");
}

// ==========================================
// WATCH VIEW & MULTI-SERVER PLAYER
// ==========================================
async function openWatch(encodedItem) {
  const item = JSON.parse(decodeURIComponent(encodedItem));
  currentMedia = item;
  const type = item.media_type;
  const title = item.title || item.name;

  saveHistory(item);

  document.getElementById("homeView").style.display = "none";
  document.getElementById("gridView").style.display = "none";
  document.getElementById("watchView").style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });

  document.getElementById("watchBackTitle").innerText = title;
  document.getElementById("npTitle").innerText = title;
  document.getElementById("detailTitle").innerText = title;
  document.getElementById("detailOverview").innerText = item.overview || "No description available.";
  document.getElementById("detailRating").innerHTML = `★ ${(item.vote_average || 0).toFixed(1)}`;
  document.getElementById("detailPosterImg").src = item.poster_path ? `${IMG_POSTER}${item.poster_path}` : "";
  document.getElementById("watchAddBtn").onclick = () => toggleWatchlist(item);

  // Render Server Buttons
  renderServerButtons();

  // Fetch Full Details (Production, Status, Genres, Trailers, Cast, Recommendations)
  if (TMDB_API_KEY && TMDB_API_KEY !== "YOUR_TMDB_API_KEY_HERE") {
    const details = await fetchTMDB(`/${type}/${item.id}?append_to_response=videos,credits,recommendations,release_dates`);
    
    document.getElementById("detailStatus").innerText = details.status || "Released";
    document.getElementById("detailAired").innerText = details.release_date || details.first_air_date || "-";
    document.getElementById("detailProd").innerText = (details.production_companies && details.production_companies[0])
      ? details.production_companies[0].name
      : "-";

    // Genres
    document.getElementById("detailGenres").innerHTML = (details.genres || [])
      .map(g => `<span class="genre-tag">${g.name}</span>`).join("");

    // Trailers
    const trailers = (details.videos?.results || []).filter(v => v.site === "YouTube").slice(0, 4);
    document.getElementById("trailerGrid").innerHTML = trailers.length
      ? trailers.map(t => `<button class="trailer-btn" onclick="playTrailer('${t.key}')"><span>${t.name}</span> <i class="fa-solid fa-play"></i></button>`).join("")
      : `<span style="font-size:12px;color:#6b7280;">No trailers available</span>`;

    // Cast
    const cast = (details.credits?.cast || []).slice(0, 5);
    document.getElementById("castList").innerHTML = cast.map(c => `
      <div class="cast-item">
        <img src="${c.profile_path ? IMG_POSTER + c.profile_path : 'https://via.placeholder.com/80/26262e/fff?text=?'}" alt="${c.name}" />
        <div>
          <div class="cast-name">${c.name}</div>
          <div class="cast-role">${c.character || ""}</div>
        </div>
      </div>
    `).join("");

    // Recommended
    const recs = details.recommendations?.results || [];
    document.getElementById("recommendedRow").innerHTML = recs.map(r => createCard({ ...r, media_type: type })).join("");

    // TV Seasons & Episodes
    if (type === "tv" && details.seasons) {
      document.getElementById("tvControls").style.display = "flex";
      const validSeasons = details.seasons.filter(s => s.season_number > 0);
      document.getElementById("seasonSelect").innerHTML = validSeasons
        .map(s => `<option value="${s.season_number}">Season ${s.season_number}</option>`).join("");
      await loadEpisodes();
    } else {
      document.getElementById("tvControls").style.display = "none";
      updateStreamSource();
    }
  } else {
    document.getElementById("tvControls").style.display = "none";
    updateStreamSource();
  }
}

async function loadEpisodes() {
  const seasonNum = document.getElementById("seasonSelect").value;
  const seasonData = await fetchTMDB(`/tv/${currentMedia.id}/season/${seasonNum}`);
  const episodes = seasonData.episodes || [];
  document.getElementById("episodeSelect").innerHTML = episodes
    .map(ep => `<option value="${ep.episode_number}">Episode ${ep.episode_number}: ${ep.name}</option>`).join("");
  updateStreamSource();
}

function renderServerButtons() {
  document.getElementById("serverGrid").innerHTML = EMBED_SERVERS.map((srv, idx) => `
    <button class="server-btn ${idx === currentServerIndex ? 'active' : ''}" onclick="switchServer(${idx})">
      <span class="server-dot"></span> ${srv.name}
    </button>
  `).join("");
}

function switchServer(index) {
  currentServerIndex = index;
  renderServerButtons();
  updateStreamSource();
}

function updateStreamSource() {
  if (!currentMedia) return;
  const server = EMBED_SERVERS[currentServerIndex];
  const iframe = document.getElementById("streamIframe");

  if (currentMedia.media_type === "tv") {
    const s = document.getElementById("seasonSelect").value || 1;
    const e = document.getElementById("episodeSelect").value || 1;
    iframe.src = server.tv(currentMedia.id, s, e);
  } else {
    iframe.src = server.movie(currentMedia.id);
  }
}

function playTrailer(youtubeKey) {
  document.getElementById("streamIframe").src = `https://www.youtube.com/embed/${youtubeKey}?autoplay=1`;
}

function closeWatchView() {
  document.getElementById("streamIframe").src = "";
  document.getElementById("watchView").style.display = "none";
  document.getElementById("homeView").style.display = "block";
}

// ==========================================
// NAVIGATION, SEARCH, NETWORKS & WATCHLIST
// ==========================================
function setActiveNav(el) {
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  if (el) el.classList.add("active");
}

function goHome(el) {
  setActiveNav(el || document.querySelector('[data-nav="home"]'));
  document.getElementById("streamIframe").src = "";
  document.getElementById("watchView").style.display = "none";
  document.getElementById("gridView").style.display = "none";
  document.getElementById("homeView").style.display = "block";
  renderSavedRows();
}

function openSearchView(el) {
  setActiveNav(el);
  document.getElementById("streamIframe").src = "";
  document.getElementById("homeView").style.display = "none";
  document.getElementById("watchView").style.display = "none";
  document.getElementById("gridView").style.display = "block";
  document.getElementById("searchBoxWrap").style.display = "block";
  document.getElementById("gridViewTitle").innerText = "Search StreamTix";
  document.getElementById("searchInput").focus();
}

let searchTimeout;
function handleSearch(e) {
  clearTimeout(searchTimeout);
  const query = e.target.value.trim();
  if (!query) return;
  searchTimeout = setTimeout(async () => {
    const data = await fetchTMDB(`/search/multi?query=${encodeURIComponent(query)}`);
    const filtered = (data.results || []).filter(i => i.media_type === "movie" || i.media_type === "tv");
    document.getElementById("gridViewTitle").innerText = `Results for "${query}"`;
    document.getElementById("mediaGrid").innerHTML = filtered.map(createCard).join("");
  }, 350);
}

async function loadBrowse(category, el) {
  setActiveNav(el);
  document.getElementById("streamIframe").src = "";
  document.getElementById("homeView").style.display = "none";
  document.getElementById("watchView").style.display = "none";
  document.getElementById("gridView").style.display = "block";
  document.getElementById("searchBoxWrap").style.display = "none";

  let endpoint = "/trending/all/week";
  let title = "Browse All Trending";

  if (category === "movie") {
    endpoint = "/movie/popular";
    title = "Popular Movies";
  } else if (category === "tv") {
    endpoint = "/tv/popular";
    title = "Popular TV Shows";
  } else if (category === "anime") {
    endpoint = "/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc";
    title = "Popular Anime";
  }

  document.getElementById("gridViewTitle").innerText = title;
  const data = await fetchTMDB(endpoint);
  document.getElementById("mediaGrid").innerHTML = (data.results || []).map(item =>
    createCard({ ...item, media_type: category === "movie" ? "movie" : (category === "tv" || category === "anime" ? "tv" : item.media_type) })
  ).join("");
}

async function filterByNetwork(networkId, name) {
  document.getElementById("homeView").style.display = "none";
  document.getElementById("gridView").style.display = "block";
  document.getElementById("searchBoxWrap").style.display = "none";
  document.getElementById("gridViewTitle").innerText = `${name} Originals & Shows`;
  const data = await fetchTMDB(`/discover/tv?with_networks=${networkId}`);
  document.getElementById("mediaGrid").innerHTML = (data.results || []).map(s => createCard({ ...s, media_type: "tv" })).join("");
}

async function filterByStudio(companyId, name) {
  document.getElementById("homeView").style.display = "none";
  document.getElementById("gridView").style.display = "block";
  document.getElementById("searchBoxWrap").style.display = "none";
  document.getElementById("gridViewTitle").innerText = `${name} Movies`;
  const data = await fetchTMDB(`/discover/movie?with_companies=${companyId}`);
  document.getElementById("mediaGrid").innerHTML = (data.results || []).map(m => createCard({ ...m, media_type: "movie" })).join("");
}

// ==========================================
// LOCAL STORAGE: WATCHLIST & CONTINUE WATCHING
// ==========================================
function toggleWatchlist(item) {
  let list = JSON.parse(localStorage.getItem("streamtix_watchlist") || "[]");
  const exists = list.find(i => i.id === item.id);
  if (exists) {
    list = list.filter(i => i.id !== item.id);
    alert("Removed from Watchlist");
  } else {
    list.unshift(item);
    alert("Added to Watchlist!");
  }
  localStorage.setItem("streamtix_watchlist", JSON.stringify(list));
}

function saveHistory(item) {
  let hist = JSON.parse(localStorage.getItem("streamtix_history") || "[]");
  hist = hist.filter(i => i.id !== item.id);
  hist.unshift(item);
  localStorage.setItem("streamtix_history", JSON.stringify(hist.slice(0, 20)));
}

function renderSavedRows() {
  const hist = JSON.parse(localStorage.getItem("streamtix_history") || "[]");
  const sec = document.getElementById("continueSection");
  if (hist.length > 0) {
    sec.style.display = "block";
    document.getElementById("continueRow").innerHTML = hist.map(createCard).join("");
  } else {
    sec.style.display = "none";
  }
}

function loadSaved(type, el) {
  setActiveNav(el);
  document.getElementById("streamIframe").src = "";
  document.getElementById("homeView").style.display = "none";
  document.getElementById("watchView").style.display = "none";
  document.getElementById("gridView").style.display = "block";
  document.getElementById("searchBoxWrap").style.display = "none";

  const key = type === "watchlist" ? "streamtix_watchlist" : "streamtix_history";
  const items = JSON.parse(localStorage.getItem(key) || "[]");
  document.getElementById("gridViewTitle").innerText = type === "watchlist" ? "My Watchlist" : "Watch History";
  document.getElementById("mediaGrid").innerHTML = items.length
    ? items.map(createCard).join("")
    : `<p style="color:#9ca3af;">No items saved here yet.</p>`;
}

function copyShareLink() {
  navigator.clipboard.writeText(window.location.href);
  alert("Link copied to clipboard!");
}

// Start App
initHome();
