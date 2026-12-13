const SUPABASE_URL = "https://suahnywkmysshkmlqftn.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1YWhueXdrbXlzc2hrbWxxZnRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1ODQ2MzgsImV4cCI6MjExMDE2MDYzOH0.c1BfJnNkLvV3vn8NC_qMW4tWFDOCGQVuLlKSkb-zq4M";

const INDORE_CENTER = { lat: 22.7196, lon: 75.8577 };
const VERIFICATION_CONTACT_PHONE = "+91 9131484821";
const SHOP_LISTING_PRICE_INR = 99;

const SESSION_KEY = "aroundu_session";
const USERS_CACHE_KEY = "aroundu_users_cache";
const NOTICES_KEY = "aroundu_notices_cache";
const IM_IN_KEY = "aroundu_im_in_ids";
const GROUPS_KEY = "aroundu_groups_cache";
const CHAT_MESSAGES_KEY = "aroundu_chat_messages_cache";
const REELS_KEY = "aroundu_reels_cache";
const SHOP_INQUIRIES_KEY = "aroundu_shop_inquiries_cache";
const INVITES_KEY = "aroundu_friend_invites_cache";

function getSupabase() {
  if (window.__arounduSupabase) return window.__arounduSupabase;
  if (window.supabase && typeof window.supabase.createClient === "function") {
    try {
      window.__arounduSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      return window.__arounduSupabase;
    } catch (err) {
      console.warn("Supabase init warning:", err.message);
    }
  }
  return null;
}

const supabaseClient = getSupabase();

let userSession = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
let currentSignupStep = 1;
let selectedSignupInterests = [];
let editSelectedInterests = [];

let otpSentToEmail = "";
let isOtpVerified = false;

let liveMapPlaces = [];
let isLoadingMapPlaces = false;
let placeFetchSeq = 0;
let radiusDebounceTimer = null;

let localNoticesList = JSON.parse(localStorage.getItem(NOTICES_KEY) || "[]");
let joinedNoticeIds = JSON.parse(localStorage.getItem(IM_IN_KEY) || "[]");
let currentNoticeFilter = "All";
let currentRadius = 10;
let currentCategory = "All";
let currentFeedTab = "Reels";

let userReelsList = JSON.parse(localStorage.getItem(REELS_KEY) || "[]");
let shopInquiriesList = JSON.parse(localStorage.getItem(SHOP_INQUIRIES_KEY) || "[]");
let friendInvitesList = JSON.parse(localStorage.getItem(INVITES_KEY) || "[]");

let communitiesList = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]");
let chatMessagesMap = JSON.parse(localStorage.getItem(CHAT_MESSAGES_KEY) || "{}");
let activeGroupId = null;
let groupChatPollTimer = null;

let reelObserver = null;
let mediaRecorderRef = null;
let recordedChunksRef = [];
let cameraStreamRef = null;
let recordedVideoBlobUrl = "";

const TOP_FEATURED_SHOP = {
  id: "featured-3-art-architecture",
  name: "3 Art Architecture",
  category: "Construction",
  area: "Silicon City, AB Road, Rau, Indore",
  distance_km: 0.0,
  source: "Top Listed • Featured",
  tagline: "Architectural drafting, 3D exterior elevations, interior layouts & turnkey planning",
  isTopFeatured: true
};

const AREA_PLACES_POOL = [
  {
    id: "area-1",
    name: "Chhappan Dukaan Food Hub",
    category: "Cafe",
    area: "New Palasia, Indore",
    lat: 22.7244,
    lon: 75.8842,
    tagline: "Evening cafes, street food & hangout spot"
  },
  {
    id: "area-2",
    name: "Rajwada Central Bazaar",
    category: "Market",
    area: "Rajwada, Indore",
    lat: 22.7185,
    lon: 75.8533,
    tagline: "Traditional local market & shopping hub"
  },
  {
    id: "area-3",
    name: "Sapna Sangeeta Books & Stationery",
    category: "Stationery",
    area: "Sapna Sangeeta Road, Indore",
    lat: 22.7027,
    lon: 75.8758,
    tagline: "Books, drafting/study stationery & prints"
  },
  {
    id: "area-4",
    name: "Treasure Island Multiplex & Mall",
    category: "Entertainment",
    area: "MG Road / Palasia, Indore",
    lat: 22.7212,
    lon: 75.8768,
    tagline: "Movies, entertainment & weekend hangout"
  },
  {
    id: "area-5",
    name: "Vijay Nagar Turf & Sports Zone",
    category: "Sports",
    area: "Vijay Nagar, Indore",
    lat: 22.7533,
    lon: 75.8937,
    tagline: "Football, box cricket & evening sports"
  },
  {
    id: "area-6",
    name: "AB Road & Rau Hardware / Building Hub",
    category: "Construction",
    area: "AB Road / Rau, Indore",
    lat: 22.6462,
    lon: 75.8109,
    tagline: "Construction materials, site supplies & planning"
  },
  {
    id: "area-7",
    name: "Bhawarkuan Student Cafe & Study Spot",
    category: "Cafe",
    area: "Bhawarkuan, Indore",
    lat: 22.6915,
    lon: 75.8675,
    tagline: "Cafes, quick bites & group meetups"
  },
  {
    id: "area-8",
    name: "Rau Circle Local Market",
    category: "Market",
    area: "Rau, Indore",
    lat: 22.6435,
    lon: 75.8068,
    tagline: "Daily essentials & local neighborhood shops"
  }
];

const SAMPLE_NOTICES = [
  {
    id: "notice-1",
    title: "Vijay Nagar Evening Football Match",
    category: "Sports",
    area: "Vijay Nagar, Indore",
    distance_km: 3.2,
    im_in_count: 14,
    expires_at: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
    author_name: "Aarav Verma"
  },
  {
    id: "notice-2",
    title: "Rau Architecture & Construction Consultation",
    category: "Construction",
    area: "Silicon City / AB Road, Indore",
    distance_km: 6.5,
    im_in_count: 7,
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    author_name: "3 Art Architecture"
  },
  {
    id: "notice-3",
    title: "Sarafa & Chhappan Night Walk Group",
    category: "Cafe",
    area: "Rajwada / Palasia, Indore",
    distance_km: 4.8,
    im_in_count: 21,
    expires_at: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
    author_name: "Neha Joshi"
  }
];

const SAMPLE_REELS = [
  {
    id: "reel-1",
    title: "Indore Evening Cafe & Hangout Spot",
    tag: "Cafe",
    location: "Vijay Nagar, Indore",
    distance_km: 4.5,
    creator: "@indore_foodie",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"
  },
  {
    id: "reel-2",
    title: "Silicon City & AB Road Site Walkthrough",
    tag: "Construction",
    location: "Silicon City / AB Road, Indore",
    distance_km: 2.4,
    creator: "@3art_indore",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
  },
  {
    id: "reel-3",
    title: "Weekend Turf & Sports Session",
    tag: "Sports",
    location: "Rau, Indore",
    distance_km: 5.8,
    creator: "@indore_sports",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
  }
];

const SAMPLE_GROUPS = [
  { id: "grp-indore-main", name: "Indore Local Circle", area: "All Indore (10 km)" },
  { id: "grp-silicon-rau", name: "Silicon City & Rau Hub", area: "Silicon City / Rau" },
  { id: "grp-vijay-nagar", name: "Vijay Nagar & AB Road", area: "Vijay Nagar / AB Road" }
];

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isAge16Plus(dobStr) {
  if (!dobStr) return false;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return false;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 16;
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function enterMainApp() {
  const authScreen = document.getElementById("auth-screen");
  const dashboard = document.getElementById("app-dashboard");

  if (authScreen) authScreen.classList.add("hidden");
  if (dashboard) dashboard.classList.remove("hidden");

  syncProfileUI();
  switchTab("explore");
  fetchLiveMapPlaces(currentRadius, currentCategory);
  if (typeof renderNotices === "function") renderNotices();
  renderFeedOrReels();
}

async function sendSignupOtp() {
  const email = String(document.getElementById("reg-email")?.value || "")
    .trim()
    .toLowerCase();

  if (!isValidEmail(email)) {
    alert("Please enter a valid email address first.");
    return;
  }

  const sb = getSupabase();
  if (!sb || !sb.auth) {
    alert("Supabase Auth is not available. Please check script loading.");
    return;
  }

  isOtpVerified = false;
  otpSentToEmail = "";

  const badge = document.getElementById("otp-badge");
  const statusEl = document.getElementById("otp-status-text");
  const inputEl = document.getElementById("reg-otp-input");

  if (badge) {
    badge.textContent = "Sending...";
    badge.className =
      "text-[10px] font-black px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-300";
  }
  if (statusEl) {
    statusEl.textContent = `Sending OTP to ${email}...`;
  }

  try {
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.origin
      }
    });

    if (error) {
      if (badge) {
        badge.textContent = "Error";
        badge.className =
          "text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300";
      }
      if (statusEl) {
        statusEl.textContent = `Could not send OTP: ${error.message}`;
      }
      alert(`OTP send failed: ${error.message}`);
      return;
    }

    otpSentToEmail = email;
    if (badge) {
      badge.textContent = "OTP Sent";
      badge.className =
        "text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300";
    }
    if (statusEl) {
      statusEl.textContent = `OTP sent to ${email}. Check Inbox or Spam folder.`;
    }
    if (inputEl) {
      inputEl.value = "";
      inputEl.focus();
    }
  } catch (err) {
    console.error("sendSignupOtp error:", err);
    if (statusEl) statusEl.textContent = `Error: ${err.message}`;
    alert(`OTP send failed: ${err.message}`);
  }
}

async function verifySignupOtp() {
  const email = String(document.getElementById("reg-email")?.value || "")
    .trim()
    .toLowerCase();
  const token = String(document.getElementById("reg-otp-input")?.value || "")
    .replace(/\s+/g, "")
    .trim();

  if (!isValidEmail(email)) {
    alert("Please enter a valid email address.");
    return;
  }
  if (!otpSentToEmail || otpSentToEmail !== email) {
    alert("Click 'Send OTP' for this email address first.");
    return;
  }
  if (!/^\d{6,8}$/.test(token)) {
    alert("Please enter the OTP code (6 to 8 digits) sent to your email.");
    return;
  }

  const sb = getSupabase();
  if (!sb || !sb.auth) {
    alert("Supabase Auth is not available. Please check script loading.");
    return;
  }

  const badge = document.getElementById("otp-badge");
  const statusEl = document.getElementById("otp-status-text");

  const { data, error } = await sb.auth.verifyOtp({
    email,
    token,
    type: "email"
  });

  if (error || !data?.session) {
    isOtpVerified = false;
    if (badge) {
      badge.textContent = "Invalid";
      badge.className =
        "text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300";
    }
    if (statusEl) {
      statusEl.textContent =
        error?.message || "Invalid or expired OTP. Send a fresh OTP and use the latest code.";
    }
    alert(error?.message || "Invalid or expired OTP. Please try again.");
    return;
  }

  isOtpVerified = true;
  if (badge) {
    badge.textContent = "Verified ✓";
    badge.className =
      "text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300";
  }
  if (statusEl) {
    statusEl.textContent = "Email OTP verified successfully.";
  }
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapOsmTagsToCategory(tags = {}) {
  const amenity = String(tags.amenity || "").toLowerCase();
  const shop = String(tags.shop || "").toLowerCase();
  const craft = String(tags.craft || "").toLowerCase();
  const leisure = String(tags.leisure || "").toLowerCase();

  if (
    ["cafe", "restaurant", "fast_food", "food_court", "bakery"].includes(amenity) ||
    ["bakery", "coffee", "confectionery"].includes(shop)
  ) {
    return "Cafe";
  }
  if (["sports_centre", "stadium", "pitch"].includes(leisure) || ["sports"].includes(shop)) {
    return "Sports";
  }
  if (["stationery", "books", "copyshop"].includes(shop)) {
    return "Stationery";
  }
  if (
    ["builder", "architect", "carpenter", "plumber", "electrician"].includes(craft) ||
    ["hardware", "building_materials"].includes(shop)
  ) {
    return "Construction";
  }
  if (["cinema", "theatre", "arts_centre"].includes(amenity)) {
    return "Entertainment";
  }
  return "Market";
}

function syncRadiusLabels(kmValue) {
  ["radiusValueDisplay", "radiusValue", "radiusLabel", "currentRadiusText"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = `${kmValue} km`;
  });
  const headerLabel = document.getElementById("header-radius-label");
  if (headerLabel) headerLabel.textContent = `${kmValue} km Radius`;
}

function getDynamicAreaPlaces(radiusKm, category) {
  const r = Number(radiusKm || 10);
  return AREA_PLACES_POOL.map((item) => {
    const dist = calculateDistanceKm(
      INDORE_CENTER.lat,
      INDORE_CENTER.lon,
      item.lat,
      item.lon
    );
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      area: item.area,
      distance_km: Number(dist.toFixed(1)),
      source: "Indore Area",
      tagline: item.tagline
    };
  })
    .filter((p) => {
      const withinR = p.distance_km <= r;
      const catOk =
        category === "All" ||
        String(p.category).toLowerCase() === String(category).toLowerCase();
      return withinR && catOk;
    })
    .sort((a, b) => a.distance_km - b.distance_km);
}

async function fetchLiveMapPlaces(radiusKm = currentRadius, category = currentCategory) {
  const seq = ++placeFetchSeq;
  currentRadius = Math.max(1, Math.min(25, Number(radiusKm || 10)));
  currentCategory = category || "All";
  syncRadiusLabels(currentRadius);

  isLoadingMapPlaces = true;
  renderShops();

  const radiusMeters = currentRadius * 1000;
  const query = `
    [out:json][timeout:10];
    (
      node["name"]["shop"](around:${radiusMeters},${INDORE_CENTER.lat},${INDORE_CENTER.lon});
      node["name"]["amenity"~"cafe|restaurant|fast_food|cinema"](around:${radiusMeters},${INDORE_CENTER.lat},${INDORE_CENTER.lon});
      node["name"]["craft"](around:${radiusMeters},${INDORE_CENTER.lat},${INDORE_CENTER.lon});
      way["name"]["shop"](around:${radiusMeters},${INDORE_CENTER.lat},${INDORE_CENTER.lon});
    );
    out center 40;
  `;

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: query
    });
    if (!res.ok) throw new Error(`Map API HTTP ${res.status}`);
    const json = await res.json();
    if (seq !== placeFetchSeq) return;

    const elements = Array.isArray(json.elements) ? json.elements : [];
    const parsed = elements
      .map((el, idx) => {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        const tags = el.tags || {};
        const name = String(tags.name || "").trim();
        if (!name || typeof lat !== "number" || typeof lon !== "number") return null;

        const dist = calculateDistanceKm(INDORE_CENTER.lat, INDORE_CENTER.lon, lat, lon);
        if (dist > currentRadius) return null;

        const addr =
          tags["addr:suburb"] ||
          tags["addr:neighbourhood"] ||
          tags["addr:street"] ||
          "Indore, MP";

        return {
          id: `osm-${el.id || idx}`,
          name,
          category: mapOsmTagsToCategory(tags),
          area: String(addr),
          distance_km: Number(dist.toFixed(1)),
          source: "OSM Live",
          tagline:
            tags.description ||
            tags.shop ||
            tags.amenity ||
            tags.craft ||
            "Nearby place in Indore"
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distance_km - b.distance_km);

    const dynamicFallback = getDynamicAreaPlaces(currentRadius, currentCategory);
    liveMapPlaces = parsed.length ? parsed : dynamicFallback;
  } catch (err) {
    if (seq !== placeFetchSeq) return;
    console.warn("OSM live fetch fallback to radius places:", err.message);
    liveMapPlaces = getDynamicAreaPlaces(currentRadius, currentCategory);
  } finally {
    if (seq === placeFetchSeq) {
      isLoadingMapPlaces = false;
      renderShops();
      renderFeedOrReels();
    }
  }
}

function setRadius(newRadiusKm, immediate = true) {
  currentRadius = Math.max(1, Math.min(25, Number(newRadiusKm || 10)));
  syncRadiusLabels(currentRadius);
  clearTimeout(radiusDebounceTimer);

  if (immediate) {
    fetchLiveMapPlaces(currentRadius, currentCategory);
  } else {
    renderShops();
    renderFeedOrReels();
    radiusDebounceTimer = setTimeout(() => {
      fetchLiveMapPlaces(currentRadius, currentCategory);
    }, 300);
  }
  if (typeof renderNotices === "function") renderNotices();
}

function setCategory(newCategory) {
  currentCategory = newCategory || "All";
  fetchLiveMapPlaces(currentRadius, currentCategory);
  if (typeof renderNotices === "function") renderNotices();
}

function switchAuthMode(mode = "login") {
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const loginBtn = document.getElementById("mode-login-btn");
  const signupBtn = document.getElementById("mode-signup-btn");

  const isSignup = mode === "signup";
  if (loginForm) loginForm.classList.toggle("hidden", isSignup);
  if (signupForm) signupForm.classList.toggle("hidden", !isSignup);

  if (loginBtn) {
    loginBtn.className = isSignup
      ? "py-2 rounded-lg text-xs font-bold text-neutral-500 hover:text-neutral-800 transition cursor-pointer"
      : "py-2 rounded-lg text-xs font-bold bg-white text-neutral-900 shadow-sm transition cursor-pointer";
  }
  if (signupBtn) {
    signupBtn.className = isSignup
      ? "py-2 rounded-lg text-xs font-bold bg-white text-neutral-900 shadow-sm transition cursor-pointer"
      : "py-2 rounded-lg text-xs font-bold text-neutral-500 hover:text-neutral-800 transition cursor-pointer";
  }

  if (isSignup) {
    goToSignupStep(currentSignupStep || 1);
  }
}

function goToSignupStep(step) {
  if (step > 1) {
    const fullName = String(document.getElementById("reg-name")?.value || "").trim();
    const email = String(document.getElementById("reg-email")?.value || "")
      .trim()
      .toLowerCase();
    const password = String(document.getElementById("reg-password")?.value || "");

    if (!fullName) {
      alert("Please enter your full name.");
      return;
    }
    if (!isValidEmail(email)) {
      alert("Please enter a valid email address.");
      return;
    }
    if (!isOtpVerified || otpSentToEmail !== email) {
      alert("Please send and verify your OTP first.");
      return;
    }
    if (password.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }
  }

  if (step > 2) {
    const usernameEl = document.getElementById("reg-username");
    const username = normalizeUsername(usernameEl?.value || "");
    const dob = String(document.getElementById("reg-dob")?.value || "").trim();
    if (usernameEl) usernameEl.value = username;

    if (!username || username.length < 3) {
      alert("Username must be at least 3 characters long (letters, numbers, and underscores only).");
      return;
    }
    if (!isAge16Plus(dob)) {
      alert("You must be at least 16 years old to create an account.");
      return;
    }
  }

  currentSignupStep = step;
  const s1 = document.getElementById("signup-step-1");
  const s2 = document.getElementById("signup-step-2");
  const s3 = document.getElementById("signup-step-3");
  const indicator = document.getElementById("step-indicator");

  if (s1) s1.classList.toggle("hidden", step !== 1);
  if (s2) s2.classList.toggle("hidden", step !== 2);
  if (s3) s3.classList.toggle("hidden", step !== 3);

  if (indicator) {
    const labels = {
      1: "Step 1 of 3 • Account & OTP",
      2: "Step 2 of 3 • Username & Age",
      3: "Step 3 of 3 • City & Interests"
    };
    indicator.textContent = labels[step] || "Step 1 of 3 • Account & OTP";
  }
}

async function handleLogin(event) {
  if (event) event.preventDefault();

  const identifierRaw = String(document.getElementById("login-identifier")?.value || "").trim();
  const password = String(document.getElementById("login-password")?.value || "");

  if (!identifierRaw || !password) {
    alert("Please enter your email or username and password.");
    return;
  }

  const cleanIdentifier = identifierRaw.toLowerCase();
  const cleanHandle = normalizeUsername(identifierRaw);

  const localUsers = JSON.parse(localStorage.getItem(USERS_CACHE_KEY) || "[]");
  let matchedUser = localUsers.find(
    (u) =>
      String(u.email || "").toLowerCase() === cleanIdentifier ||
      normalizeUsername(u.username) === cleanHandle
  );

  const sb = getSupabase();
  if (!matchedUser && sb) {
    const byEmail = await sb.from("profiles").select("*").ilike("email", cleanIdentifier).limit(1);
    if (byEmail.data && byEmail.data.length) {
      matchedUser = byEmail.data[0];
    } else if (cleanHandle) {
      const byUsername = await sb
        .from("profiles")
        .select("*")
        .ilike("username", cleanHandle)
        .limit(1);
      if (byUsername.data && byUsername.data.length) {
        matchedUser = byUsername.data[0];
      }
    }
  }

  if (!matchedUser) {
    alert("Account not found. Please sign up to create a new account.");
    return;
  }

  if (matchedUser.password && matchedUser.password !== password) {
    alert("Incorrect password. Please try again.");
    return;
  }

  const cache = JSON.parse(localStorage.getItem(USERS_CACHE_KEY) || "[]").filter(
    (u) => String(u.email || "").toLowerCase() !== String(matchedUser.email || "").toLowerCase()
  );
  cache.push(matchedUser);
  localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(cache));

  userSession = matchedUser;
  localStorage.setItem(SESSION_KEY, JSON.stringify(userSession));
  enterMainApp();
}

function toggleInterest(el, mode = "signup") {
  const tag =
    typeof el === "string"
      ? el
      : el?.getAttribute?.("data-interest") || String(el?.textContent || "").trim();
  if (!tag) return;

  const list = mode === "edit" ? editSelectedInterests : selectedSignupInterests;
  const idx = list.indexOf(tag);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(tag);
  }
  renderInterestButtons(mode);
}

function renderInterestButtons(mode = "signup") {
  const containerId = mode === "edit" ? "edit-interests" : "reg-interests";
  const container = document.getElementById(containerId);
  if (!container) return;

  const activeList = mode === "edit" ? editSelectedInterests : selectedSignupInterests;
  container.querySelectorAll("[data-interest]").forEach((btn) => {
    const val = btn.getAttribute("data-interest");
    const active = activeList.includes(val);
    btn.classList.toggle("active", active);
    btn.classList.toggle("bg-pink-600", active);
    btn.classList.toggle("text-white", active);
    btn.classList.toggle("border-pink-600", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

async function isUsernameTaken(username, excludeUserId = null) {
  const cleanUser = normalizeUsername(username);
  if (!cleanUser) return true;

  const localUsers = JSON.parse(localStorage.getItem(USERS_CACHE_KEY) || "[]");
  const existsLocally = localUsers.some(
    (u) => normalizeUsername(u.username) === cleanUser && u.id !== excludeUserId
  );
  if (existsLocally) return true;

  const sb = getSupabase();
  if (!sb) return false;

  let query = sb.from("profiles").select("id, username").ilike("username", cleanUser);
  if (excludeUserId) query = query.neq("id", excludeUserId);

  const { data, error } = await query.limit(1);
  if (error) {
    console.warn("Supabase username check warning:", error.message);
    return false;
  }

  return Array.isArray(data) && data.length > 0;
}

async function completeOnboarding(event) {
  if (event) event.preventDefault();

  const fullName = String(document.getElementById("reg-name")?.value || "").trim();
  const email = String(document.getElementById("reg-email")?.value || "")
    .trim()
    .toLowerCase();
  const password = String(document.getElementById("reg-password")?.value || "");
  const usernameEl = document.getElementById("reg-username");
  const username = normalizeUsername(usernameEl?.value || "");
  const dob = String(document.getElementById("reg-dob")?.value || "").trim();
  const city = String(document.getElementById("reg-city")?.value || "Indore").trim();

  if (usernameEl) usernameEl.value = username;

  if (
    !fullName ||
    !isValidEmail(email) ||
    !isOtpVerified ||
    otpSentToEmail !== email ||
    password.length < 6
  ) {
    goToSignupStep(1);
    alert("Please complete Step 1, verify OTP, and enter a 6+ character password.");
    return;
  }
  if (!username || username.length < 3 || !isAge16Plus(dob)) {
    goToSignupStep(2);
    alert("Please complete Step 2 with a 3+ character username and a 16+ date of birth.");
    return;
  }

  try {
    const taken = await isUsernameTaken(username);
    if (taken) {
      goToSignupStep(2);
      alert(`The username "${username}" is already taken. Please choose another one.`);
      return;
    }

    const profileData = {
      full_name: fullName,
      email: email,
      username: username,
      dob: dob,
      city: city,
      password: password,
      otp_verified: true,
      interests: [...selectedSignupInterests],
      updated_at: new Date().toISOString()
    };

    const userId =
      userSession?.id ||
      (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `usr-${Date.now()}`);

    let savedRecord = {
      ...profileData,
      id: userId
    };

    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb
        .from("profiles")
        .upsert(profileData, { onConflict: "email" })
        .select()
        .single();

      if (error) {
        if (error.code === "23505" || String(error.message).toLowerCase().includes("unique")) {
          goToSignupStep(2);
          alert(`The username "${username}" is already registered. Please choose a different username.`);
          return;
        }
        console.warn("Supabase profile upsert warning:", error.message);
      } else if (data) {
        savedRecord = { ...data, password };
      }
    }

    const cache = JSON.parse(localStorage.getItem(USERS_CACHE_KEY) || "[]").filter(
      (u) => u.email !== email && u.username !== username
    );
    cache.push(savedRecord);
    localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(cache));

    userSession = savedRecord;
    localStorage.setItem(SESSION_KEY, JSON.stringify(userSession));

    enterMainApp();
  } catch (err) {
    console.error("Account creation failed:", err);
    alert(err.message || "Unable to create your account. Please try again.");
  }
}

async function saveProfileChanges(event) {
  if (event) event.preventDefault();
  if (!userSession) return;

  const newUsername = normalizeUsername(
    document.getElementById("editUsername")?.value || userSession.username
  );
  const newName = String(
    document.getElementById("editFullName")?.value || userSession.full_name || ""
  ).trim();
  const newCity = String(
    document.getElementById("editCity")?.value || userSession.city || "Indore"
  ).trim();

  if (!newUsername || newUsername.length < 3) {
    alert("Username must be at least 3 characters long.");
    return;
  }

  try {
    const taken = await isUsernameTaken(newUsername, userSession.id);
    if (taken) {
      alert(`The username "${newUsername}" is already in use by another member.`);
      return;
    }

    const updates = {
      full_name: newName || userSession.full_name,
      username: newUsername,
      city: newCity,
      interests: editSelectedInterests.length ? editSelectedInterests : userSession.interests || [],
      updated_at: new Date().toISOString()
    };

    const sb = getSupabase();
    if (sb) {
      const { data, error } = await sb
        .from("profiles")
        .update(updates)
        .eq("email", userSession.email)
        .select()
        .single();

      if (error) {
        if (error.code === "23505" || String(error.message).toLowerCase().includes("unique")) {
          alert(`The username "${newUsername}" is already taken.`);
          return;
        }
        console.warn("Supabase profile update warning:", error.message);
      } else if (data) {
        updates.id = data.id;
      }
    }

    userSession = { ...userSession, ...updates };
    localStorage.setItem(SESSION_KEY, JSON.stringify(userSession));
    syncProfileUI();
    alert("Profile changes saved.");
  } catch (err) {
    console.error("Profile update failed:", err);
    alert(err.message || "Unable to save profile changes. Please try again.");
  }
}

function handleLogout() {
  stopCameraRecord(false);
  localStorage.removeItem(SESSION_KEY);
  userSession = null;
  currentSignupStep = 1;
  isOtpVerified = false;
  otpSentToEmail = "";
  const authScreen = document.getElementById("auth-screen");
  const dashboard = document.getElementById("app-dashboard");
  if (dashboard) dashboard.classList.add("hidden");
  if (authScreen) authScreen.classList.remove("hidden");
  switchAuthMode("login");
}

function switchTab(tabName) {
  const sections = ["explore", "reels", "shops", "notices", "groups", "profile"];
  sections.forEach((sec) => {
    const panel = document.getElementById(`section-${sec}`);
    const tabBtn = document.getElementById(`tab-${sec}`);
    if (panel) {
      panel.classList.toggle("hidden", sec !== tabName);
    }
    if (tabBtn) {
      tabBtn.classList.toggle("text-pink-600", sec === tabName);
      tabBtn.classList.toggle("border-b-2", sec === tabName);
      tabBtn.classList.toggle("border-pink-600", sec === tabName);
    }
  });
  if (tabName === "reels") {
    renderFeedOrReels();
  }
}

function syncProfileUI() {
  if (!userSession) return;

  const nameBadge = document.getElementById("profileNameDisplay");
  const userBadge = document.getElementById("profileUsernameDisplay");
  const cityBadge = document.getElementById("profileCityDisplay");
  const vendorPhoneEl = document.getElementById("vendorVerificationPhone");

  if (nameBadge) nameBadge.textContent = userSession.full_name || "AroundU Member";
  if (userBadge) userBadge.textContent = `@${userSession.username || "user"}`;
  if (cityBadge) cityBadge.textContent = `City: ${userSession.city || "Indore"}`;
  if (vendorPhoneEl) vendorPhoneEl.textContent = VERIFICATION_CONTACT_PHONE;

  const editFullNameEl = document.getElementById("editFullName");
  const editUsernameEl = document.getElementById("editUsername");
  const editCityEl = document.getElementById("editCity");

  if (editFullNameEl) editFullNameEl.value = userSession.full_name || "";
  if (editUsernameEl) editUsernameEl.value = userSession.username || "";
  if (editCityEl) editCityEl.value = userSession.city || "Indore";

  editSelectedInterests = Array.isArray(userSession.interests) ? [...userSession.interests] : [];
  renderInterestButtons("edit");
}

function renderShops() {
  const container = document.getElementById("shopsContainer");
  const preview = document.getElementById("exploreShopsPreview");
  const badge = document.getElementById("shopsCountBadge");

  const showTopFeatured =
    currentCategory === "All" ||
    String(currentCategory).toLowerCase() === "construction";

  const filteredShops = liveMapPlaces.filter((shop) => {
    const withinRadius = Number(shop.distance_km ?? 2) <= Number(currentRadius || 10);
    const matchesCategory =
      currentCategory === "All" ||
      String(shop.category || "").toLowerCase() === String(currentCategory).toLowerCase();
    return withinRadius && matchesCategory;
  });

  const combinedList = showTopFeatured
    ? [TOP_FEATURED_SHOP, ...filteredShops.filter((s) => s.id !== TOP_FEATURED_SHOP.id)]
    : filteredShops;

  if (badge) {
    badge.textContent = `${combinedList.length} within ${currentRadius} km`;
  }

  if (isLoadingMapPlaces && !combinedList.length) {
    const loadingHtml = `<p class="text-xs text-neutral-500 bg-white p-4 rounded-2xl border border-neutral-200/80">Fetching places in Indore within ${escapeHtml(currentRadius)} km...</p>`;
    if (container) container.innerHTML = loadingHtml;
    if (preview) preview.innerHTML = loadingHtml;
    return;
  }

  const cardsHtml = combinedList.length
    ? combinedList
        .map((shop) => {
          const isFeatured = Boolean(shop.isTopFeatured);
          return `
            <div class="${
              isFeatured
                ? "bg-gradient-to-r from-pink-50/90 via-white to-purple-50/70 border-2 border-pink-300"
                : "bg-white border-neutral-200/80"
            } p-4 rounded-2xl border flex flex-col gap-1.5 card-pop">
              <div class="flex items-center justify-between text-[10px] font-bold">
                <span class="${
                  isFeatured ? "text-pink-700 bg-pink-100 px-2 py-0.5 rounded-full" : "text-pink-600"
                } uppercase">
                  ${escapeHtml(isFeatured ? "★ Top Listed • " + shop.category : shop.category + " • " + shop.source)}
                </span>
                <span class="text-neutral-500">${
                  isFeatured ? "Featured" : `${Number(shop.distance_km).toFixed(1)} km`
                }</span>
              </div>
              <h4 class="text-sm font-bold text-neutral-900">${escapeHtml(shop.name)}</h4>
              <p class="text-xs text-neutral-600">${escapeHtml(shop.tagline)}</p>
              <span class="text-[11px] font-medium text-neutral-500">${escapeHtml(shop.area)}</span>
            </div>
          `;
        })
        .join("")
    : `<p class="text-xs text-neutral-500 bg-white p-4 rounded-2xl border border-neutral-200/80">No places found within ${escapeHtml(currentRadius)} km for this category.</p>`;

  if (container) container.innerHTML = cardsHtml;
  if (preview) preview.innerHTML = cardsHtml;
}

async function submitShopListingInquiry(event) {
  if (event) event.preventDefault();

  const shopName = String(document.getElementById("shopInquiryName")?.value || "").trim();
  const area = String(document.getElementById("shopInquiryArea")?.value || "Indore").trim();
  const phone = String(document.getElementById("shopInquiryPhone")?.value || "").trim();

  if (!shopName || !phone) {
    alert("Please enter your shop name and contact phone number.");
    return;
  }

  const inquiry = {
    id: `shop-inq-${Date.now()}`,
    shop_name: shopName,
    area,
    phone,
    plan_inr: SHOP_LISTING_PRICE_INR,
    submitted_by: userSession?.username || "guest",
    created_at: new Date().toISOString()
  };

  shopInquiriesList = [inquiry, ...shopInquiriesList];
  localStorage.setItem(SHOP_INQUIRIES_KEY, JSON.stringify(shopInquiriesList));

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from("shop_listing_inquiries").insert([inquiry]);
    if (error) console.warn("Supabase shop inquiry warning:", error.message);
  }

  const nameEl = document.getElementById("shopInquiryName");
  const areaEl = document.getElementById("shopInquiryArea");
  const phoneEl = document.getElementById("shopInquiryPhone");
  if (nameEl) nameEl.value = "";
  if (areaEl) areaEl.value = "";
  if (phoneEl) phoneEl.value = "";

  alert(
    `Request received for "${shopName}" (₹${SHOP_LISTING_PRICE_INR}/month plan). You can also call or WhatsApp ${VERIFICATION_CONTACT_PHONE} directly.`
  );
}

function toggleReelModal(show) {
  const modal = document.getElementById("reelComposerModal");
  if (!modal) return;
  modal.classList.toggle("hidden", !show);
  if (!show) stopCameraRecord(false);
}

async function startCameraRecord() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: true
    });
    cameraStreamRef = stream;
    recordedChunksRef = [];
    recordedVideoBlobUrl = "";

    const preview = document.getElementById("cameraPreviewVid");
    if (preview) {
      preview.srcObject = stream;
      preview.classList.remove("hidden");
    }

    mediaRecorderRef = new MediaRecorder(stream);
    mediaRecorderRef.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunksRef.push(e.data);
    };
    mediaRecorderRef.onstop = () => {
      const blob = new Blob(recordedChunksRef, { type: "video/webm" });
      recordedVideoBlobUrl = URL.createObjectURL(blob);
      const urlEl = document.getElementById("reelVideoUrl");
      if (urlEl) urlEl.value = recordedVideoBlobUrl;
    };
    mediaRecorderRef.start();

    document.getElementById("startCamBtn")?.classList.add("hidden");
    document.getElementById("stopCamBtn")?.classList.remove("hidden");
  } catch (err) {
    alert("Camera access nahi mila: " + err.message);
  }
}

function stopCameraRecord(finalizeClip = true) {
  if (mediaRecorderRef && mediaRecorderRef.state !== "inactive") {
    if (!finalizeClip) mediaRecorderRef.onstop = null;
    mediaRecorderRef.stop();
  }
  if (cameraStreamRef) {
    cameraStreamRef.getTracks().forEach((t) => t.stop());
    cameraStreamRef = null;
  }
  const preview = document.getElementById("cameraPreviewVid");
  if (preview) {
    preview.srcObject = null;
    preview.classList.add("hidden");
  }
  document.getElementById("startCamBtn")?.classList.remove("hidden");
  document.getElementById("stopCamBtn")?.classList.add("hidden");
}

async function createReel(event) {
  if (event) event.preventDefault();

  const title = String(document.getElementById("reelTitle")?.value || "").trim();
  const tag = String(document.getElementById("reelCategory")?.value || "Cafe").trim();
  const location = String(document.getElementById("reelArea")?.value || "Indore").trim();
  const fileEl = document.getElementById("reelVideoFile");
  const urlRaw = String(document.getElementById("reelVideoUrl")?.value || "").trim();

  if (!title) {
    alert("Please enter a reel caption.");
    return;
  }

  let videoSrc =
    urlRaw ||
    recordedVideoBlobUrl ||
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
  if (fileEl && fileEl.files && fileEl.files[0]) {
    videoSrc = URL.createObjectURL(fileEl.files[0]);
  }

  const creatorHandle = userSession?.username ? `@${userSession.username}` : "@indore_creator";
  const newReel = {
    id: `reel-${Date.now()}`,
    title,
    tag,
    location,
    distance_km: 2.0,
    creator: creatorHandle,
    videoUrl: videoSrc
  };

  userReelsList = [newReel, ...userReelsList];
  try {
    localStorage.setItem(
      REELS_KEY,
      JSON.stringify(
        userReelsList.filter(
          (r) => !String(r.videoUrl).startsWith("blob:") && !String(r.videoUrl).startsWith("http://localhost")
        )
      )
    );
  } catch (_) {}

  const sb = getSupabase();
  if (sb && !String(videoSrc).startsWith("blob:")) {
    const { error } = await sb.from("reels").insert([newReel]);
    if (error) console.warn("Supabase reels sync warning:", error.message);
  }

  const titleEl = document.getElementById("reelTitle");
  const urlEl = document.getElementById("reelVideoUrl");
  if (titleEl) titleEl.value = "";
  if (urlEl) urlEl.value = "";
  if (fileEl) fileEl.value = "";
  recordedVideoBlobUrl = "";

  toggleReelModal(false);
  renderFeedOrReels();
}

function toggleReelPlay(videoId) {
  const vid = document.getElementById(videoId);
  if (!vid) return;
  if (vid.paused) {
    vid.play().catch(() => {});
  } else {
    vid.pause();
  }
}

function toggleReelMute(videoId, btnEl) {
  const vid = document.getElementById(videoId);
  if (!vid) return;
  vid.muted = !vid.muted;
  if (btnEl) btnEl.textContent = vid.muted ? "🔇" : "🔊";
}

function renderFeedOrReels() {
  const container =
    document.getElementById("reelsTabContainer") ||
    document.getElementById("reelsFeedContainer");
  if (!container) return;

  const combined = [...(Array.isArray(userReelsList) ? userReelsList : []), ...SAMPLE_REELS];
  const filtered = combined.filter((reel) => {
    const withinRadius = Number(reel.distance_km ?? 2) <= Number(currentRadius || 10);
    const catMatch =
      currentCategory === "All" ||
      String(reel.tag || "").toLowerCase().includes(String(currentCategory).toLowerCase()) ||
      String(currentCategory).toLowerCase().includes(String(reel.tag || "").toLowerCase());
    return withinRadius && catMatch;
  });

  if (!filtered.length) {
    container.innerHTML = `<p class="text-xs text-neutral-500 bg-white p-4 rounded-2xl border border-neutral-200/80">No reels found within ${escapeHtml(currentRadius)} km for this filter.</p>`;
    return;
  }

  container.innerHTML = filtered
    .map((reel, idx) => {
      const vidId = `reel-vid-${escapeHtml(reel.id || idx)}`;
      return `
        <div class="relative snap-start shrink-0 w-full h-[68vh] bg-black rounded-2xl overflow-hidden shadow-md">
          <video
            id="${vidId}"
            src="${escapeHtml(reel.videoUrl)}"
            class="w-full h-full object-cover"
            playsinline
            muted
            loop
            onclick="toggleReelPlay('${vidId}')"
          ></video>

          <div class="absolute top-3 left-3 right-3 flex items-center justify-between text-white">
            <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm">
              ${escapeHtml(reel.tag || "Local")} • ${escapeHtml(reel.location || "Indore")}
            </span>
            <button
              type="button"
              onclick="toggleReelMute('${vidId}', this)"
              class="w-8 h-8 rounded-full bg-black/55 text-xs flex items-center justify-center cursor-pointer"
            >
              🔇
            </button>
          </div>

          <div class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-white">
            <p class="text-xs font-black">${escapeHtml(reel.creator || "@indore_user")}</p>
            <p class="text-xs text-neutral-100 mt-0.5">${escapeHtml(reel.title || "Local Reel")}</p>
          </div>
        </div>
      `;
    })
    .join("");

  if (reelObserver) reelObserver.disconnect();
  reelObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const vid = entry.target.querySelector("video");
        if (!vid) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    },
    { root: container, threshold: [0.6] }
  );

  container.querySelectorAll(".snap-start").forEach((card) => reelObserver.observe(card));
}

function setFeedTab(tabName) {
  currentFeedTab = tabName;
  renderFeedOrReels();
}

function setNoticeFilter(filterName) {
  currentNoticeFilter = filterName;
  if (typeof renderNotices === "function") {
    renderNotices();
  }
}

function getActiveNotices() {
  const source = localNoticesList.length ? localNoticesList : SAMPLE_NOTICES;
  const now = Date.now();

  return source.filter((item) => {
    const notExpired = !item.expires_at || new Date(item.expires_at).getTime() > now;
    const withinRadius = Number(item.distance_km ?? 2) <= Number(currentRadius || 10);
    const matchesCategory =
      currentCategory === "All" ||
      String(item.category || "").toLowerCase() === String(currentCategory).toLowerCase();
    const matchesFilter =
      currentNoticeFilter === "All" ||
      (currentNoticeFilter === "Joined" && joinedNoticeIds.includes(item.id));

    return notExpired && withinRadius && matchesCategory && matchesFilter;
  });
}

async function createNotice(event) {
  if (event) event.preventDefault();

  const title = String(document.getElementById("noticeTitle")?.value || "").trim();
  const category = String(document.getElementById("noticeCategory")?.value || "General").trim();
  const area = String(document.getElementById("noticeArea")?.value || "Indore").trim();
  const hoursValid = Math.max(
    1,
    Number(document.getElementById("noticeExpiryHours")?.value || 12)
  );

  if (!title) {
    alert("Please enter a notice title.");
    return;
  }

  const baseList = localNoticesList.length ? localNoticesList : [...SAMPLE_NOTICES];
  const newNotice = {
    id: `notice-${Date.now()}`,
    title,
    category,
    area,
    distance_km: 2.5,
    im_in_count: 1,
    expires_at: new Date(Date.now() + hoursValid * 60 * 60 * 1000).toISOString(),
    author_name: userSession?.full_name || "Local Member"
  };

  if (!joinedNoticeIds.includes(newNotice.id)) {
    joinedNoticeIds.push(newNotice.id);
    localStorage.setItem(IM_IN_KEY, JSON.stringify(joinedNoticeIds));
  }

  localNoticesList = [newNotice, ...baseList];
  localStorage.setItem(NOTICES_KEY, JSON.stringify(localNoticesList));

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from("notices").insert([newNotice]);
    if (error) console.warn("Supabase notices sync warning:", error.message);
  }

  const titleEl = document.getElementById("noticeTitle");
  const areaEl = document.getElementById("noticeArea");
  if (titleEl) titleEl.value = "";
  if (areaEl) areaEl.value = "";

  if (typeof renderNotices === "function") {
    renderNotices();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const slider = document.getElementById("radiusSlider");
  if (slider) {
    slider.value = String(currentRadius);
    slider.addEventListener("input", (e) => setRadius(e.target.value, false));
    slider.addEventListener("change", (e) => setRadius(e.target.value, true));
  }

  const catSelect = document.getElementById("categoryFilter");
  if (catSelect) {
    catSelect.value = currentCategory;
    catSelect.addEventListener("change", (e) => setCategory(e.target.value));
  }

  if (userSession) {
    enterMainApp();
  } else {
    fetchLiveMapPlaces(currentRadius, currentCategory);
  }
});
