/* ============================================
   TRIBUNA - API Module (sportsrc.org)
   ============================================ */

const API = (() => {
  const BASE = 'https://api.sportsrc.org';
  // Demo key - falls back to demo data if API unavailable
  const API_KEY = 'demo';

  let allMatches = [];
  let filteredMatches = [];
  let countries = new Set();
  let leagues = new Set();
  let sports = new Set();
  let refreshTimer = null;

  /* ---- Fetch with error handling ---- */
  async function fetchData(endpoint, params = {}) {
    const url = new URL(`${BASE}${endpoint}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    console.log('[TRIBUNA API] Fetching:', url.toString());

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'x-api-key': API_KEY
        }
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      console.log('[TRIBUNA API] Response:', data);
      return data;
    } catch (err) {
      clearTimeout(timeout);
      console.warn('[TRIBUNA API] Error, using demo data:', err.message);
      return null;
    }
  }

  /* ---- Generate demo matches (realistic) ---- */
  function generateDemoMatches() {
    const now = new Date();
    const fixtures = [
      // LIVE
      { id: 'f001', home: 'Real Madrid', away: 'Barcelona', league: 'La Liga', country: 'España', sport: 'Fútbol', status: 'live', minute: '63', scoreH: 2, scoreA: 1, flag: '🇪🇸' },
      { id: 'f002', home: 'Man City', away: 'Arsenal', league: 'Premier League', country: 'Inglaterra', sport: 'Fútbol', status: 'live', minute: '41', scoreH: 1, scoreA: 1, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
      { id: 'f003', home: 'PSG', away: 'Lyon', league: 'Ligue 1', country: 'Francia', sport: 'Fútbol', status: 'live', minute: '78', scoreH: 3, scoreA: 0, flag: '🇫🇷' },
      { id: 'f004', home: 'Bayern Munich', away: 'Borussia Dortmund', league: 'Bundesliga', country: 'Alemania', sport: 'Fútbol', status: 'live', minute: '55', scoreH: 1, scoreA: 2, flag: '🇩🇪' },
      { id: 'f005', home: 'Inter Milan', away: 'Juventus', league: 'Serie A', country: 'Italia', sport: 'Fútbol', status: 'live', minute: '22', scoreH: 0, scoreA: 0, flag: '🇮🇹' },
      // UPCOMING
      { id: 'f006', home: 'Atletico Madrid', away: 'Sevilla', league: 'La Liga', country: 'España', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 45), flag: '🇪🇸' },
      { id: 'f007', home: 'Liverpool', away: 'Chelsea', league: 'Premier League', country: 'Inglaterra', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 90), flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
      { id: 'f008', home: 'Benfica', away: 'Porto', league: 'Primeira Liga', country: 'Portugal', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 120), flag: '🇵🇹' },
      { id: 'f009', home: 'Ajax', away: 'PSV', league: 'Eredivisie', country: 'Holanda', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 180), flag: '🇳🇱' },
      { id: 'f010', home: 'Boca Juniors', away: 'River Plate', league: 'Liga Profesional', country: 'Argentina', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 240), flag: '🇦🇷' },
      { id: 'f011', home: 'Flamengo', away: 'Palmeiras', league: 'Brasileirão', country: 'Brasil', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 300), flag: '🇧🇷' },
      { id: 'f012', home: 'Tigres UANL', away: 'Club América', league: 'Liga MX', country: 'México', sport: 'Fútbol', status: 'upcoming', time: addMinutes(now, 360), flag: '🇲🇽' },
      // BASKETBALL
      { id: 'b001', home: 'LA Lakers', away: 'Golden State', league: 'NBA', country: 'USA', sport: 'Basketball', status: 'live', minute: 'Q3 8:24', scoreH: 78, scoreA: 82, flag: '🇺🇸' },
      { id: 'b002', home: 'Boston Celtics', away: 'Miami Heat', league: 'NBA', country: 'USA', sport: 'Basketball', status: 'upcoming', time: addMinutes(now, 150), flag: '🇺🇸' },
      // TENNIS
      { id: 't001', home: 'Djokovic', away: 'Alcaraz', league: 'Roland Garros', country: 'Francia', sport: 'Tenis', status: 'live', minute: 'Set 2', scoreH: 1, scoreA: 1, flag: '🇫🇷' },
      { id: 't002', home: 'Sinner', away: 'Medvedev', league: 'Wimbledon', country: 'Inglaterra', sport: 'Tenis', status: 'upcoming', time: addMinutes(now, 60), flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
      // FINISHED
      { id: 'f013', home: 'Napoli', away: 'Roma', league: 'Serie A', country: 'Italia', sport: 'Fútbol', status: 'finished', scoreH: 2, scoreA: 2, flag: '🇮🇹' },
      { id: 'f014', home: 'Villarreal', away: 'Valencia', league: 'La Liga', country: 'España', sport: 'Fútbol', status: 'finished', scoreH: 1, scoreA: 0, flag: '🇪🇸' },
      { id: 'f015', home: 'Tottenham', away: 'Man United', league: 'Premier League', country: 'Inglaterra', sport: 'Fútbol', status: 'finished', scoreH: 3, scoreA: 1, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
      { id: 'f016', home: 'Sporting CP', away: 'Braga', league: 'Primeira Liga', country: 'Portugal', sport: 'Fútbol', status: 'finished', scoreH: 2, scoreA: 0, flag: '🇵🇹' },
      { id: 'f017', home: 'Dortmund', away: 'Leverkusen', league: 'Bundesliga', country: 'Alemania', sport: 'Fútbol', status: 'finished', scoreH: 0, scoreA: 1, flag: '🇩🇪' },
    ];

    return fixtures.map(f => ({
      ...f,
      odds: generateOdds(f),
      markets: generateAllMarkets(f)
    }));
  }

  function addMinutes(date, mins) {
    return new Date(date.getTime() + mins * 60000);
  }

  /* ---- Generate realistic odds ---- */
  function generateOdds(match) {
    // Slightly randomize but keep realistic ratios
    const seed = match.id.charCodeAt(match.id.length - 1);
    const r = (min, max, offset = 0) => {
      const base = min + ((seed + offset) % 100) / 100 * (max - min);
      return Math.round(base * 100) / 100;
    };

    const home = r(1.20, 3.80, 0);
    const draw = r(2.80, 4.20, 30);
    const away = r(1.20, 5.50, 60);

    return { home, draw, away };
  }

  /* ---- Generate full markets ---- */
  function generateAllMarkets(match) {
    const rand = (min, max, seed = 1) => {
      const s = (match.id.charCodeAt(match.id.length - 1) * seed) % 100;
      return Math.round((min + s / 100 * (max - min)) * 100) / 100;
    };

    return {
      '1X2': [
        { id: 'home_win', label: match.home, odds: rand(1.20, 4.00, 1) },
        { id: 'draw', label: 'Empate', odds: rand(2.60, 4.50, 2) },
        { id: 'away_win', label: match.away, odds: rand(1.20, 5.50, 3) },
      ],
      'Doble Oportunidad': [
        { id: 'dc_1x', label: '1X', odds: rand(1.05, 1.60, 4) },
        { id: 'dc_x2', label: 'X2', odds: rand(1.05, 1.80, 5) },
        { id: 'dc_12', label: '12', odds: rand(1.10, 2.00, 6) },
      ],
      'Apuesta sin Empate': [
        { id: 'no_draw_home', label: match.home, odds: rand(1.20, 2.80, 7) },
        { id: 'no_draw_away', label: match.away, odds: rand(1.20, 3.50, 8) },
      ],
      'Total Goles': [
        { id: 'over_05', label: 'Más 0.5', odds: rand(1.02, 1.15, 9) },
        { id: 'under_05', label: 'Menos 0.5', odds: rand(4.00, 8.00, 10) },
        { id: 'over_15', label: 'Más 1.5', odds: rand(1.10, 1.60, 11) },
        { id: 'under_15', label: 'Menos 1.5', odds: rand(1.80, 3.50, 12) },
        { id: 'over_25', label: 'Más 2.5', odds: rand(1.50, 2.40, 13) },
        { id: 'under_25', label: 'Menos 2.5', odds: rand(1.60, 2.80, 14) },
        { id: 'over_35', label: 'Más 3.5', odds: rand(2.20, 4.00, 15) },
        { id: 'under_35', label: 'Menos 3.5', odds: rand(1.20, 1.80, 16) },
        { id: 'over_45', label: 'Más 4.5', odds: rand(3.50, 7.00, 17) },
        { id: 'under_45', label: 'Menos 4.5', odds: rand(1.05, 1.35, 18) },
      ],
      'Ambos Marcan': [
        { id: 'btts_yes', label: 'Sí', odds: rand(1.45, 2.20, 19) },
        { id: 'btts_no', label: 'No', odds: rand(1.55, 2.50, 20) },
      ],
      'Córners': [
        { id: 'corners_over7', label: 'Más 7.5', odds: rand(1.50, 2.20, 21) },
        { id: 'corners_under7', label: 'Menos 7.5', odds: rand(1.60, 2.40, 22) },
        { id: 'corners_over9', label: 'Más 9.5', odds: rand(2.00, 3.50, 23) },
        { id: 'corners_under9', label: 'Menos 9.5', odds: rand(1.25, 1.80, 24) },
        { id: 'corners_over11', label: 'Más 11.5', odds: rand(3.00, 5.50, 25) },
        { id: 'corners_under11', label: 'Menos 11.5', odds: rand(1.05, 1.40, 26) },
      ],
      'Tarjetas Amarillas': [
        { id: 'yellow_over15', label: 'Más 1.5', odds: rand(1.30, 1.90, 27) },
        { id: 'yellow_under15', label: 'Menos 1.5', odds: rand(1.80, 3.00, 28) },
        { id: 'yellow_over25', label: 'Más 2.5', odds: rand(1.70, 2.60, 29) },
        { id: 'yellow_under25', label: 'Menos 2.5', odds: rand(1.40, 2.00, 30) },
        { id: 'yellow_over35', label: 'Más 3.5', odds: rand(2.50, 4.50, 31) },
        { id: 'yellow_under35', label: 'Menos 3.5', odds: rand(1.10, 1.50, 32) },
      ],
      'Hándicap Asiático': [
        { id: 'hdc_home_m1', label: `${match.home} -1`, odds: rand(1.60, 3.20, 33) },
        { id: 'hdc_away_p1', label: `${match.away} +1`, odds: rand(1.40, 2.60, 34) },
        { id: 'hdc_home_m2', label: `${match.home} -2`, odds: rand(2.50, 5.00, 35) },
        { id: 'hdc_away_p2', label: `${match.away} +2`, odds: rand(1.15, 2.00, 36) },
      ],
      'Primer Equipo Marca': [
        { id: 'first_home', label: match.home, odds: rand(1.50, 2.80, 37) },
        { id: 'first_away', label: match.away, odds: rand(1.80, 3.60, 38) },
        { id: 'first_none', label: 'Sin goles', odds: rand(5.00, 12.00, 39) },
      ],
      'Faltas': [
        { id: 'fouls_over15', label: 'Más 15.5', odds: rand(1.40, 2.10, 40) },
        { id: 'fouls_under15', label: 'Menos 15.5', odds: rand(1.65, 2.50, 41) },
        { id: 'fouls_over20', label: 'Más 20.5', odds: rand(2.00, 3.50, 42) },
        { id: 'fouls_under20', label: 'Menos 20.5', odds: rand(1.25, 1.75, 43) },
      ],
      'Tiros a Portería': [
        { id: 'sot_over4', label: 'Más 4.5', odds: rand(1.45, 2.20, 44) },
        { id: 'sot_under4', label: 'Menos 4.5', odds: rand(1.55, 2.40, 45) },
        { id: 'sot_over7', label: 'Más 7.5', odds: rand(2.10, 4.00, 46) },
        { id: 'sot_under7', label: 'Menos 7.5', odds: rand(1.15, 1.60, 47) },
      ],
      'Fuera de Juego': [
        { id: 'offside_over2', label: 'Más 2.5', odds: rand(1.50, 2.30, 48) },
        { id: 'offside_under2', label: 'Menos 2.5', odds: rand(1.55, 2.40, 49) },
      ],
      'Saques de Banda': [
        { id: 'throw_over15', label: 'Más 15.5', odds: rand(1.55, 2.50, 50) },
        { id: 'throw_under15', label: 'Menos 15.5', odds: rand(1.40, 2.10, 51) },
        { id: 'throw_over20', label: 'Más 20.5', odds: rand(2.20, 3.80, 52) },
        { id: 'throw_under20', label: 'Menos 20.5', odds: rand(1.15, 1.60, 53) },
      ],
      'Goles 1er Tiempo': [
        { id: 'ht_over05', label: 'Más 0.5 1T', odds: rand(1.40, 1.90, 54) },
        { id: 'ht_under05', label: 'Menos 0.5 1T', odds: rand(1.85, 3.00, 55) },
        { id: 'ht_over15', label: 'Más 1.5 1T', odds: rand(2.00, 3.50, 56) },
        { id: 'ht_under15', label: 'Menos 1.5 1T', odds: rand(1.30, 1.80, 57) },
      ],
      'Goles 2do Tiempo': [
        { id: 'st_over05', label: 'Más 0.5 2T', odds: rand(1.25, 1.70, 58) },
        { id: 'st_under05', label: 'Menos 0.5 2T', odds: rand(2.20, 3.80, 59) },
        { id: 'st_over15', label: 'Más 1.5 2T', odds: rand(1.70, 2.80, 60) },
        { id: 'st_under15', label: 'Menos 1.5 2T', odds: rand(1.40, 2.10, 61) },
      ],
      'Tiro al Poste': [
        { id: 'post_yes', label: 'Sí habrá', odds: rand(1.80, 3.20, 62) },
        { id: 'post_no', label: 'No habrá', odds: rand(1.30, 1.80, 63) },
      ],
      'Saques de Puerta': [
        { id: 'gk_over15', label: 'Más 15.5', odds: rand(1.60, 2.40, 64) },
        { id: 'gk_under15', label: 'Menos 15.5', odds: rand(1.45, 2.10, 65) },
      ]
    };
  }

  /* ---- Load matches (real API + fallback) ---- */
  async function loadMatches(showLoader = true) {
    console.log('[TRIBUNA] Loading matches...');

    if (showLoader) {
      document.dispatchEvent(new CustomEvent('tribuna:loading', { detail: true }));
    }

    let matches = null;

    // Try real API first
    try {
      const liveData = await fetchData('/v2/fixtures', {
        status: 'in_play,1h,2h,ht,et,bt,p,susp',
        limit: 20
      });

      const upcomingData = await fetchData('/v2/fixtures', {
        status: 'ns',
        limit: 30,
        next: 20
      });

      if (liveData && liveData.response && liveData.response.length > 0) {
        const live = liveData.response.map(normalizeMatch);
        const upcoming = (upcomingData?.response || []).map(normalizeMatch);
        matches = [...live, ...upcoming];
        console.log('[TRIBUNA] Real API data loaded:', matches.length, 'matches');
      }
    } catch (e) {
      console.warn('[TRIBUNA] API failed, using demo data');
    }

    // Fallback to demo
    if (!matches || matches.length === 0) {
      matches = generateDemoMatches();
      console.log('[TRIBUNA] Demo data loaded:', matches.length, 'matches');
    }

    allMatches = matches;
    extractFilters(matches);

    document.dispatchEvent(new CustomEvent('tribuna:loading', { detail: false }));
    document.dispatchEvent(new CustomEvent('tribuna:matches_loaded', { detail: matches }));

    return matches;
  }

  /* ---- Normalize API response ---- */
  function normalizeMatch(apiMatch) {
    const fixture = apiMatch.fixture || apiMatch;
    const teams = apiMatch.teams || {};
    const goals = apiMatch.goals || {};
    const league = apiMatch.league || {};

    return {
      id: String(fixture.id || Math.random()),
      home: teams.home?.name || 'Equipo Local',
      away: teams.away?.name || 'Equipo Visitante',
      league: league.name || 'Liga',
      country: league.country || 'Internacional',
      sport: 'Fútbol',
      flag: '🌍',
      status: normalizeStatus(fixture.status?.short),
      minute: fixture.status?.elapsed ? `${fixture.status.elapsed}'` : '',
      scoreH: goals.home ?? null,
      scoreA: goals.away ?? null,
      time: fixture.date ? new Date(fixture.date) : null,
      odds: null,
      markets: null,
      _raw: apiMatch
    };
  }

  function normalizeStatus(s) {
    if (!s) return 'upcoming';
    if (['1H','2H','HT','ET','BT','P','SUSP','INT','LIVE'].includes(s)) return 'live';
    if (['FT','AET','PEN','AWD','WO'].includes(s)) return 'finished';
    return 'upcoming';
  }

  /* ---- Extract filter options ---- */
  function extractFilters(matches) {
    countries.clear(); leagues.clear(); sports.clear();
    matches.forEach(m => {
      if (m.country) countries.add(m.country);
      if (m.league) leagues.add(m.league);
      if (m.sport) sports.add(m.sport);
    });
    document.dispatchEvent(new CustomEvent('tribuna:filters_ready', {
      detail: {
        countries: [...countries].sort(),
        leagues: [...leagues].sort(),
        sports: [...sports].sort()
      }
    }));
  }

  /* ---- Filter matches ---- */
  function filterMatches({ country = 'all', league = 'all', sport = 'all', search = '', status = 'all' } = {}) {
    filteredMatches = allMatches.filter(m => {
      if (country !== 'all' && m.country !== country) return false;
      if (league !== 'all' && m.league !== league) return false;
      if (sport !== 'all' && m.sport !== sport) return false;
      if (status !== 'all' && m.status !== status) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.home.toLowerCase().includes(q) ||
          m.away.toLowerCase().includes(q) ||
          m.league.toLowerCase().includes(q) ||
          m.country.toLowerCase().includes(q)
        );
      }
      return true;
    });
    document.dispatchEvent(new CustomEvent('tribuna:filtered', { detail: filteredMatches }));
    return filteredMatches;
  }

  /* ---- Get match by ID ---- */
  function getMatch(id) {
    return allMatches.find(m => m.id === id);
  }

  /* ---- Get odds for a match (lazy generate) ---- */
  function ensureOdds(match) {
    if (!match.odds) match.odds = generateOdds(match);
    if (!match.markets) match.markets = generateAllMarkets(match);
    return match;
  }

  /* ---- Auto refresh ---- */
  function startAutoRefresh(intervalMs = 45000) {
    stopAutoRefresh();
    refreshTimer = setInterval(() => {
      console.log('[TRIBUNA] Auto-refreshing matches...');
      loadMatches(false);
      document.dispatchEvent(new CustomEvent('tribuna:auto_refresh'));
    }, intervalMs);
    console.log('[TRIBUNA] Auto-refresh started:', intervalMs / 1000, 'sec');
  }

  function stopAutoRefresh() {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
  }

  /* ---- Public API ---- */
  return {
    loadMatches,
    filterMatches,
    getMatch,
    ensureOdds,
    startAutoRefresh,
    stopAutoRefresh,
    getAllMatches: () => allMatches,
    getFilteredMatches: () => filteredMatches.length ? filteredMatches : allMatches
  };
})();