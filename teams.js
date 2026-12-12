const TEAMS_BY_LEAGUE = {
  "Todas as Ligas": [], // Preenchido automaticamente abaixo (apenas clubes)
  "Premier League": [
    "Arsenal",
    "Aston Villa",
    "Bournemouth",
    "Brentford",
    "Brighton",
    "Chelsea",
    "Crystal Palace",
    "Everton",
    "Fulham",
    "Liverpool",
    "Manchester City",
    "Manchester United",
    "Newcastle",
    "Nottingham Forest",
    "Tottenham",
    "West Ham",
    "Wolverhampton"
  ],
  "La Liga": [
    "Athletic Bilbao",
    "Atlético de Madrid",
    "Barcelona",
    "Betis",
    "Celta de Vigo",
    "Girona",
    "Real Madrid",
    "Real Sociedad",
    "Sevilla",
    "Valencia",
    "Villarreal"
  ],
  "Serie A (Itália)": [
    "Atalanta",
    "Bologna",
    "Fiorentina",
    "Inter de Milão",
    "Juventus",
    "Lazio",
    "Milan",
    "Napoli",
    "Roma",
    "Torino"
  ],
  "Bundesliga": [
    "Bayer Leverkusen",
    "Bayern de Munique",
    "Borussia Dortmund",
    "Eintracht Frankfurt",
    "Freiburg",
    "RB Leipzig",
    "Stuttgart",
    "Wolfsburg"
  ],
  "Ligue 1": [
    "Lens",
    "Lille",
    "Lyon",
    "Monaco",
    "Nice",
    "Olympique de Marseille",
    "PSG",
    "Rennes"
  ],
  "Resto da Europa": [
    "Ajax",
    "Benfica",
    "Celtic",
    "Fenerbahçe",
    "Feyenoord",
    "Galatasaray",
    "Porto",
    "PSV",
    "Sporting"
  ],
  "Brasileirão & América": [
    "Athletico-PR",
    "Atlético-MG",
    "Bahia",
    "Boca Juniors",
    "Botafogo",
    "Corinthians",
    "Cruzeiro",
    "Flamengo",
    "Fluminense",
    "Grêmio",
    "Internacional",
    "Palmeiras",
    "River Plate",
    "Santos",
    "São Paulo",
    "Vasco"
  ],
  "Seleções": [
    "Alemanha",
    "Argentina",
    "Bélgica",
    "Brasil",
    "Colômbia",
    "Croácia",
    "Espanha",
    "Estados Unidos",
    "França",
    "Holanda",
    "Inglaterra",
    "Itália",
    "Japão",
    "Marrocos",
    "Portugal",
    "Uruguai"
  ],
  "Saudita & MLS": [
    "Al-Ahli",
    "Al-Hilal",
    "Al-Ittihad",
    "Al-Nassr",
    "Inter Miami",
    "LA Galaxy",
    "LAFC"
  ]
};

// IDs oficiais da CDN de escudos da ESPN (PNG transparente, alta definição e suporte a CORS)
const ESPN_TEAM_IDS = {
  // Premier League
  "Arsenal": 359,
  "Aston Villa": 362,
  "Bournemouth": 349,
  "Brentford": 337,
  "Brighton": 331,
  "Chelsea": 363,
  "Crystal Palace": 384,
  "Everton": 368,
  "Fulham": 370,
  "Liverpool": 364,
  "Manchester City": 382,
  "Manchester United": 360,
  "Newcastle": 361,
  "Nottingham Forest": 393,
  "Tottenham": 367,
  "West Ham": 371,
  "Wolverhampton": 380,

  // La Liga
  "Athletic Bilbao": 93,
  "Atlético de Madrid": 1068,
  "Barcelona": 83,
  "Betis": 244,
  "Celta de Vigo": 85,
  "Girona": 9812,
  "Real Madrid": 86,
  "Real Sociedad": 89,
  "Sevilla": 243,
  "Valencia": 94,
  "Villarreal": 102,

  // Serie A
  "Atalanta": 105,
  "Bologna": 107,
  "Fiorentina": 109,
  "Inter de Milão": 110,
  "Juventus": 111,
  "Lazio": 112,
  "Milan": 103,
  "Napoli": 114,
  "Roma": 104,
  "Torino": 239,

  // Bundesliga
  "Bayer Leverkusen": 131,
  "Bayern de Munique": 132,
  "Borussia Dortmund": 124,
  "Eintracht Frankfurt": 125,
  "Freiburg": 126,
  "RB Leipzig": 11420,
  "Stuttgart": 134,
  "Wolfsburg": 138,

  // Ligue 1
  "Lens": 175,
  "Lille": 166,
  "Lyon": 167,
  "Monaco": 174,
  "Nice": 2502,
  "Olympique de Marseille": 176,
  "PSG": 160,
  "Rennes": 169,

  // Resto da Europa
  "Ajax": 139,
  "Benfica": 1929,
  "Celtic": 256,
  "Fenerbahçe": 436,
  "Feyenoord": 142,
  "Galatasaray": 432,
  "Porto": 437,
  "PSV": 148,
  "Sporting": 2250,

  // Brasileirão & América
  "Athletico-PR": 3458,
  "Atlético-MG": 7632,
  "Bahia": 9967,
  "Boca Juniors": 5,
  "Botafogo": 6086,
  "Corinthians": 874,
  "Cruzeiro": 2022,
  "Flamengo": 819,
  "Fluminense": 3445,
  "Grêmio": 6273,
  "Internacional": 1936,
  "Palmeiras": 2029,
  "River Plate": 16,
  "Santos": 2674,
  "São Paulo": 2026,
  "Vasco": 3454,

  // Saudita & MLS
  "Al-Ahli": 8329,
  "Al-Hilal": 929,
  "Al-Ittihad": 2317,
  "Al-Nassr": 817,
  "Inter Miami": 20232,
  "LA Galaxy": 187,
  "LAFC": 18966,

  // Seleções
  "Alemanha": 481,
  "Argentina": 202,
  "Bélgica": 459,
  "Brasil": 205,
  "Colômbia": 208,
  "Croácia": 477,
  "Espanha": 164,
  "Estados Unidos": 660,
  "França": 478,
  "Holanda": 449,
  "Inglaterra": 448,
  "Itália": 162,
  "Japão": 627,
  "Marrocos": 2869,
  "Portugal": 482,
  "Uruguai": 212
};

// Preenche "Todas as Ligas" apenas com CLUBES (sem Seleções)
TEAMS_BY_LEAGUE["Todas as Ligas"] = Object.entries(TEAMS_BY_LEAGUE)
  .filter(([league]) => league !== "Todas as Ligas" && league !== "Seleções")
  .flatMap(([, teams]) => teams)
  .sort((a, b) => a.localeCompare(b));

const TeamsCatalog = {
  getLeagues() {
    return Object.keys(TEAMS_BY_LEAGUE);
  },

  getTeamsByLeague(league) {
    if (!league || !TEAMS_BY_LEAGUE[league]) {
      return TEAMS_BY_LEAGUE["Todas as Ligas"];
    }
    return TEAMS_BY_LEAGUE[league];
  },

  /**
   * Escudo neutro de fallback caso o usuário digite um time fora do catálogo ou fique offline.
   */
  getFallbackCrestUrl(teamName) {
    const clean = (teamName || "").trim();
    const letters = clean.replace(/[^a-zA-ZÀ-ÿ]/g, "").toUpperCase();
    const abbr = letters.slice(0, 3) || "FC";

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
        <path d="M12 8 H52 V31 C52 45 32 56 32 56 C32 56 12 45 12 31 Z"
              fill="#1e293b" stroke="#64748b" stroke-width="3" />
        <text x="32" y="36" text-anchor="middle"
              font-family="Inter, Arial, sans-serif" font-weight="800"
              font-size="16" fill="#cbd5e1">
          ${abbr}
        </text>
      </svg>
    `.trim();

    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  },

  /**
   * Retorna a URL oficial do escudo real do clube/seleção (PNG transparente).
   */
  getCrestDataUrl(teamName) {
    const clean = (teamName || "").trim();
    if (!clean) return this.getFallbackCrestUrl("");

    let espnId = ESPN_TEAM_IDS[clean];
    if (!espnId) {
      const foundKey = Object.keys(ESPN_TEAM_IDS).find(
        (k) => k.toLowerCase() === clean.toLowerCase()
      );
      if (foundKey) espnId = ESPN_TEAM_IDS[foundKey];
    }

    if (espnId) {
      return `https://a.espncdn.com/i/teamlogos/soccer/500/${espnId}.png`;
    }

    return this.getFallbackCrestUrl(clean);
  },

  /**
   * Retorna o HTML do escudo oficial com fallback automático caso falhe o carregamento.
   */
  renderCrestImg(teamName, size = 22) {
    if (!teamName) return "";
    const src = this.getCrestDataUrl(teamName);
    const fallback = this.getFallbackCrestUrl(teamName);
    return `<img src="${src}" onerror="this.onerror=null;this.src='${fallback}';" alt="${teamName}" class="club-crest" style="width:${size}px;height:${size}px;" />`;
  },

  /**
   * Sorteia um time.
   * Quando selectedLeague === "Todas as Ligas", sorteia apenas entre ligas de CLUBES (exclui Seleções).
   */
  getRandomTeam(selectedLeague = "Todas as Ligas", excludeTeam = "") {
    let targetLeague = selectedLeague;

    if (!targetLeague || targetLeague === "Todas as Ligas") {
      const clubLeagues = this.getLeagues().filter(
        (l) => l !== "Todas as Ligas" && l !== "Seleções"
      );
      targetLeague = clubLeagues[Math.floor(Math.random() * clubLeagues.length)];
    }

    const pool = this.getTeamsByLeague(targetLeague).filter(
      (t) => t.toLowerCase() !== excludeTeam.trim().toLowerCase()
    );

    const list = pool.length > 0 ? pool : this.getTeamsByLeague(targetLeague);
    const team = list[Math.floor(Math.random() * list.length)];

    return {
      league: targetLeague,
      team
    };
  }
};