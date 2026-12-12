document.addEventListener("DOMContentLoaded", () => {
  // =========================================================
  // ESTADO DA APLICAÇÃO
  // =========================================================
  let currentTournament = null;
  let setupPlayers = [];

  // =========================================================
  // ELEMENTOS DO DOM
  // =========================================================
  const views = {
    home: document.getElementById("view-home"),
    league: document.getElementById("view-league"),
    knockout: document.getElementById("view-knockout")
  };

  const topbarSubtitle = document.getElementById("topbar-subtitle");
  const tournamentActions = document.getElementById("tournament-actions");
  const toastEl = document.getElementById("toast");

  // Hub Inicial
  const formNewTourney = document.getElementById("form-new-tournament");
  const inputTourneyName = document.getElementById("input-tourney-name");
  const modeRadios = document.querySelectorAll('input[name="tourney-mode"]');
  const knockoutOptionsBox = document.getElementById("knockout-options-box");
  const selectDrawType = document.getElementById("select-draw-type");
  const knockoutCountHint = document.getElementById("knockout-count-hint");
  const inputPlayerName = document.getElementById("input-player-name");
  const btnAddSetupPlayer = document.getElementById("btn-add-setup-player");
  const setupPlayersList = document.getElementById("setup-players-list");
  const setupPlayerCount = document.getElementById("setup-player-count");
  const manualPairsBox = document.getElementById("manual-pairs-box");
  const manualPairsContainer = document.getElementById("manual-pairs-container");
  const savedTournamentsList = document.getElementById("saved-tournaments-list");

  // =========================================================
  // UTILITÁRIOS GERAIS
  // =========================================================
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function switchView(viewName) {
    Object.entries(views).forEach(([key, el]) => {
      el.hidden = key !== viewName;
      el.classList.toggle("active", key === viewName);
    });

    if (viewName === "home") {
      currentTournament = null;
      topbarSubtitle.textContent = "Hub de Campeonatos";
      tournamentActions.hidden = true;
      renderSavedTournaments();
    } else {
      tournamentActions.hidden = false;
    }
  }

  function populateLeagueSelect(selectEl) {
    const leagues = TeamsCatalog.getLeagues();
    selectEl.innerHTML = leagues
      .map((l) => `<option value="${l}">${l}</option>`)
      .join("");
  }

  function updateDatalistForLeague(leagueSelect, datalistEl) {
    const teams = TeamsCatalog.getTeamsByLeague(leagueSelect.value);
    datalistEl.innerHTML = teams.map((t) => `<option value="${t}"></option>`).join("");
  }

  function syncTeamInputCrest(teamInput) {
    if (!teamInput || !teamInput._crestImg) return;
    const val = teamInput.value.trim();
    teamInput._crestImg.src = TeamsCatalog.getCrestDataUrl(val);
    teamInput._crestImg.alt = val || "Escudo";
  }

  function setupTeamPicker(leagueSelectId, teamInputId, datalistId, randBtnId) {
    const leagueSelect = document.getElementById(leagueSelectId);
    const teamInput = document.getElementById(teamInputId);
    const datalist = document.getElementById(datalistId);
    const randBtn = document.getElementById(randBtnId);

    // Envolve o input para exibir o escudo estilo SofaScore dentro do campo
    const wrap = document.createElement("div");
    wrap.className = "team-input-wrap";
    teamInput.parentNode.insertBefore(wrap, teamInput);
    wrap.appendChild(teamInput);

    const crestImg = document.createElement("img");
    crestImg.className = "club-crest team-input-crest";
    crestImg.src = TeamsCatalog.getCrestDataUrl("");
    crestImg.alt = "Escudo";
    wrap.insertBefore(crestImg, teamInput);
    teamInput._crestImg = crestImg;

    teamInput.addEventListener("input", () => syncTeamInputCrest(teamInput));
    teamInput.addEventListener("change", () => syncTeamInputCrest(teamInput));

    populateLeagueSelect(leagueSelect);
    updateDatalistForLeague(leagueSelect, datalist);

    leagueSelect.addEventListener("change", () => {
      updateDatalistForLeague(leagueSelect, datalist);
    });

    randBtn.addEventListener("click", () => {
      const picked = TeamsCatalog.getRandomTeam(leagueSelect.value, teamInput.value);
      if (leagueSelect.value === "Todas as Ligas") {
        showToast(`🎲 ${picked.team} (${picked.league})`);
      }
      teamInput.value = picked.team;
      syncTeamInputCrest(teamInput);
    });
  }

  // Controles de placar (+ e -)
  document.querySelectorAll(".btn-score").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const delta = Number(btn.dataset.delta);
      const next = Math.max(0, Math.min(99, Number(target.value || 0) + delta));
      target.value = next;

      if (btn.dataset.target.startsWith("ko-")) {
        checkKnockoutPenaltiesVisibility();
      }
    });
  });

  // =========================================================
  // TELA 1: HUB INICIAL & CRIAÇÃO DE CAMPEONATO
  // =========================================================
  function getSelectedMode() {
    const checked = document.querySelector('input[name="tourney-mode"]:checked');
    return checked ? checked.value : "league";
  }

  function updateSetupKnockoutUI() {
    const isKo = getSelectedMode() === "knockout";
    knockoutOptionsBox.hidden = !isKo;

    if (!isKo) {
      manualPairsBox.hidden = true;
      return;
    }

    const count = setupPlayers.length;
    if (count < 2) {
      knockoutCountHint.textContent = "Adicione pelo menos 2 participantes.";
    } else {
      let size = 2;
      while (size < count) size *= 2;
      const byes = size - count;
      knockoutCountHint.textContent =
        byes === 0
          ? `Chave exata de ${size} jogadores (sem folgas na 1ª fase).`
          : `Chave de ${size} vagas: ${byes} jogador(es) avançam direto de folga na 1ª fase.`;
    }

    const isManual = selectDrawType.value === "manual" && count >= 2;
    manualPairsBox.hidden = !isManual;
    if (isManual) {
      renderManualPairsBuilder();
    }
  }

  function renderManualPairsBuilder() {
    const count = setupPlayers.length;
    let size = 2;
    while (size < count) size *= 2;
    const matchCount = size / 2;

    const optionsHtml = [
      `<option value="">-- Folga (Bye) --</option>`,
      ...setupPlayers.map((p) => `<option value="${p}">${p}</option>`)
    ].join("");

    manualPairsContainer.innerHTML = "";
    for (let i = 0; i < matchCount; i++) {
      const row = document.createElement("div");
      row.className = "manual-pair-row";
      row.innerHTML = `
        <select class="manual-p1" data-idx="${i}">${optionsHtml}</select>
        <span class="muted">×</span>
        <select class="manual-p2" data-idx="${i}">${optionsHtml}</select>
      `;
      manualPairsContainer.appendChild(row);
    }
  }

  function renderSetupPlayers() {
    setupPlayerCount.textContent = setupPlayers.length;
    setupPlayersList.innerHTML = setupPlayers
      .map(
        (name, idx) => `
        <span class="chip">
          ${name}
          <button type="button" data-remove-idx="${idx}" title="Remover">&times;</button>
        </span>
      `
      )
      .join("");

    setupPlayersList.querySelectorAll("button[data-remove-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.removeIdx);
        setupPlayers.splice(idx, 1);
        renderSetupPlayers();
        updateSetupKnockoutUI();
      });
    });

    updateSetupKnockoutUI();
  }

  function addSetupPlayer() {
    const raw = inputPlayerName.value.trim();
    if (!raw) return;

    const exists = setupPlayers.some((p) => p.toLowerCase() === raw.toLowerCase());
    if (exists) {
      showToast("Esse participante já está na lista!");
      return;
    }

    setupPlayers.push(raw);
    inputPlayerName.value = "";
    inputPlayerName.focus();
    renderSetupPlayers();
  }

  btnAddSetupPlayer.addEventListener("click", addSetupPlayer);
  inputPlayerName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSetupPlayer();
    }
  });

  modeRadios.forEach((r) => r.addEventListener("change", updateSetupKnockoutUI));
  selectDrawType.addEventListener("change", updateSetupKnockoutUI);

  formNewTourney.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = inputTourneyName.value.trim();
    const mode = getSelectedMode();

    if (!name) {
      showToast("Dê um nome para a competição!");
      return;
    }

    if (setupPlayers.length < 2) {
      showToast("Adicione pelo menos 2 participantes.");
      return;
    }

    let manualPairs = [];
    if (mode === "knockout" && selectDrawType.value === "manual") {
      const p1Selects = [...manualPairsContainer.querySelectorAll(".manual-p1")];
      const p2Selects = [...manualPairsContainer.querySelectorAll(".manual-p2")];
      const chosen = [];

      for (let i = 0; i < p1Selects.length; i++) {
        const p1 = p1Selects[i].value || null;
        const p2 = p2Selects[i].value || null;
        if (!p1 && !p2) {
          showToast(`Preencha pelo menos um lado no Confronto ${i + 1}.`);
          return;
        }
        if (p1) chosen.push(p1);
        if (p2) chosen.push(p2);
        manualPairs.push([p1, p2]);
      }

      const uniqueChosen = new Set(chosen);
      if (uniqueChosen.size !== setupPlayers.length || chosen.length !== setupPlayers.length) {
        showToast("Cada participante deve aparecer exatamente uma vez nas chaves.");
        return;
      }
    }

    const newTournament = {
      id: `tourney_${Date.now()}`,
      name,
      mode,
      players: [...setupPlayers],
      fixtures: mode === "league" ? LeagueEngine.generateFixtures(setupPlayers, 1, false) : [],
      matches: [],
      bracket:
        mode === "knockout"
          ? BracketEngine.createBracket(setupPlayers, selectDrawType.value, manualPairs)
          : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    StorageManager.upsert(newTournament);

    // Reseta formulário
    inputTourneyName.value = "";
    setupPlayers = [];
    renderSetupPlayers();

    openTournament(newTournament.id);
    showToast("Campeonato criado!");
  });

  function renderSavedTournaments() {
    const list = StorageManager.getAll();
    if (list.length === 0) {
      savedTournamentsList.innerHTML = `
        <div class="empty-state">
          Nenhum campeonato salvo ainda.<br/>
          Crie o primeiro ao lado para começar a resenha!
        </div>
      `;
      return;
    }

    savedTournamentsList.innerHTML = list
      .map((t) => {
        const isKo = t.mode === "knockout";
        const badge = isKo
          ? `<span class="badge badge-knockout">Mata-Mata</span>`
          : `<span class="badge badge-league">Pontos Corridos</span>`;
        const dateStr = new Date(t.createdAt).toLocaleDateString("pt-BR");
        const extra = isKo
          ? t.bracket?.champion
            ? `🏆 Campeão: ${t.bracket.champion}`
            : "Em andamento"
          : `${(t.matches || []).length} jogo(s)`;

        return `
          <div class="saved-item">
            <div class="saved-item-info" data-open-id="${t.id}">
              <div class="saved-item-title">
                <span>${t.name}</span>
                ${badge}
              </div>
              <div class="saved-item-meta">
                ${t.players.length} jogadores • ${extra} • ${dateStr}
              </div>
            </div>
            <button type="button" class="btn btn-danger-ghost" data-delete-id="${t.id}" title="Excluir campeonato">
              🗑️
            </button>
          </div>
        `;
      })
      .join("");

    savedTournamentsList.querySelectorAll("[data-open-id]").forEach((el) => {
      el.addEventListener("click", () => openTournament(el.dataset.openId));
    });

    savedTournamentsList.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirm("Deseja realmente excluir este campeonato salvo?")) {
          StorageManager.remove(btn.dataset.deleteId);
          renderSavedTournaments();
          showToast("Campeonato excluído.");
        }
      });
    });
  }

  function openTournament(id) {
    const tourney = StorageManager.getById(id);
    if (!tourney) return;

    if (tourney.mode === "league" && !Array.isArray(tourney.fixtures)) {
      tourney.fixtures = LeagueEngine.generateFixtures(tourney.players, 1, false);
      StorageManager.upsert(tourney);
    }

    currentTournament = tourney;
    topbarSubtitle.textContent = tourney.name;

    if (tourney.mode === "knockout") {
      switchView("knockout");
      renderKnockoutView();
    } else {
      switchView("league");
      document.getElementById("league-active-match-box").hidden = true;
      renderLeagueView();
    }
  }

  // =========================================================
  // TELA 2: PONTOS CORRIDOS (CONFRONTOS POR RODADA + PARTIDA)
  // =========================================================
  const activeMatchBox = document.getElementById("league-active-match-box");
  const fixtureIdInput = document.getElementById("league-fixture-id");
  const activeRoundLabel = document.getElementById("active-fixture-round-label");
  const activeFixtureTitle = document.getElementById("active-fixture-title");

  setupTeamPicker("league-home-league", "league-home-team", "datalist-home-teams", "btn-rand-home");
  setupTeamPicker("league-away-league", "league-away-team", "datalist-away-teams", "btn-rand-away");

  document.getElementById("btn-randomize-both-teams").addEventListener("click", () => {
    const homeLeague = document.getElementById("league-home-league").value;
    const awayLeague = document.getElementById("league-away-league").value;

    const pick1 = TeamsCatalog.getRandomTeam(homeLeague);
    const pick2 = TeamsCatalog.getRandomTeam(awayLeague, pick1.team);

    const homeInput = document.getElementById("league-home-team");
    const awayInput = document.getElementById("league-away-team");
    homeInput.value = pick1.team;
    awayInput.value = pick2.team;
    syncTeamInputCrest(homeInput);
    syncTeamInputCrest(awayInput);
    showToast(`🎲 ${pick1.team} × ${pick2.team}`);
  });

  function openLeagueFixturePanel(fixture = null) {
    if (!currentTournament) return;

    const homeSel = document.getElementById("league-home-player");
    const awaySel = document.getElementById("league-away-player");
    const homeTeamInput = document.getElementById("league-home-team");
    const awayTeamInput = document.getElementById("league-away-team");
    const homeGoalsInput = document.getElementById("league-home-goals");
    const awayGoalsInput = document.getElementById("league-away-goals");

    const opts = currentTournament.players
      .map((p) => `<option value="${p}">${p}</option>`)
      .join("");
    homeSel.innerHTML = opts;
    awaySel.innerHTML = opts;

    if (fixture) {
      fixtureIdInput.value = fixture.id;
      activeRoundLabel.textContent = `Rodada ${fixture.round}`;
      activeFixtureTitle.textContent = `${fixture.homePlayer} × ${fixture.awayPlayer}`;
      homeSel.value = fixture.homePlayer;
      awaySel.value = fixture.awayPlayer;

      const existingMatch = fixture.matchId
        ? (currentTournament.matches || []).find((m) => m.id === fixture.matchId)
        : null;

      if (existingMatch) {
        homeTeamInput.value = existingMatch.homeTeam;
        awayTeamInput.value = existingMatch.awayTeam;
        homeGoalsInput.value = existingMatch.homeGoals;
        awayGoalsInput.value = existingMatch.awayGoals;
      } else {
        homeTeamInput.value = "";
        awayTeamInput.value = "";
        homeGoalsInput.value = 0;
        awayGoalsInput.value = 0;
      }
    } else {
      fixtureIdInput.value = "";
      activeRoundLabel.textContent = "Partida Extra";
      activeFixtureTitle.textContent = "Jogo Avulso";
      if (currentTournament.players.length > 1) {
        awaySel.selectedIndex = 1;
      }
      homeTeamInput.value = "";
      awayTeamInput.value = "";
      homeGoalsInput.value = 0;
      awayGoalsInput.value = 0;
    }

    syncTeamInputCrest(homeTeamInput);
    syncTeamInputCrest(awayTeamInput);

    activeMatchBox.hidden = false;
    activeMatchBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.getElementById("btn-open-custom-match").addEventListener("click", () => {
    openLeagueFixturePanel(null);
  });

  document.getElementById("btn-close-active-fixture").addEventListener("click", () => {
    activeMatchBox.hidden = true;
    fixtureIdInput.value = "";
  });

  document.getElementById("btn-league-add-return").addEventListener("click", () => {
    if (!currentTournament) return;
    const existingFixtures = currentTournament.fixtures || [];
    const maxRound = existingFixtures.reduce((max, f) => Math.max(max, f.round), 0);
    const turnCount =
      maxRound > 0 ? Math.round(maxRound / Math.max(1, currentTournament.players.length - 1)) : 0;
    const invert = turnCount % 2 === 1;

    const newFixtures = LeagueEngine.generateFixtures(
      currentTournament.players,
      maxRound + 1,
      invert
    );
    currentTournament.fixtures = [...existingFixtures, ...newFixtures];
    StorageManager.upsert(currentTournament);
    renderLeagueView();
    showToast("Novas rodadas geradas!");
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.hidden = true;
        p.classList.remove("active");
      });

      tab.classList.add("active");
      const panel = document.getElementById(`panel-${tab.dataset.tab}`);
      if (panel) {
        panel.hidden = false;
        panel.classList.add("active");
      }
    });
  });

  document.getElementById("btn-league-add-player").addEventListener("click", () => {
    if (!currentTournament) return;
    const name = prompt("Nome do novo participante:");
    if (!name || !name.trim()) return;

    const clean = name.trim();
    if (currentTournament.players.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      showToast("Participante já existe!");
      return;
    }

    currentTournament.players.push(clean);

    const existingFixtures = currentTournament.fixtures || [];
    const maxRound = existingFixtures.reduce((max, f) => Math.max(max, f.round), 0);
    const extraRound = maxRound + 1;

    currentTournament.players.forEach((other, idx) => {
      if (other !== clean) {
        existingFixtures.push({
          id: `fix_extra_${Date.now()}_${idx}`,
          round: extraRound,
          homePlayer: clean,
          awayPlayer: other,
          matchId: null
        });
      }
    });

    currentTournament.fixtures = existingFixtures;
    StorageManager.upsert(currentTournament);
    renderLeagueView();
    showToast(`${clean} adicionado e confrontos gerados!`);
  });

  document.getElementById("form-league-match").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentTournament) return;

    const fixtureId = fixtureIdInput.value;
    const homePlayer = document.getElementById("league-home-player").value;
    const awayPlayer = document.getElementById("league-away-player").value;
    const homeTeam = document.getElementById("league-home-team").value.trim();
    const awayTeam = document.getElementById("league-away-team").value.trim();
    const homeGoals = Number(document.getElementById("league-home-goals").value);
    const awayGoals = Number(document.getElementById("league-away-goals").value);

    if (homePlayer === awayPlayer) {
      showToast("Escolha dois jogadores diferentes para a partida!");
      return;
    }

    if (!homeTeam || !awayTeam) {
      showToast("Informe os dois times da partida!");
      return;
    }

    const fixture = fixtureId
      ? (currentTournament.fixtures || []).find((f) => f.id === fixtureId)
      : null;

    if (fixture && fixture.matchId) {
      const existingIdx = currentTournament.matches.findIndex((m) => m.id === fixture.matchId);
      if (existingIdx >= 0) {
        currentTournament.matches[existingIdx] = {
          ...currentTournament.matches[existingIdx],
          homePlayer,
          awayPlayer,
          homeTeam,
          awayTeam,
          homeGoals,
          awayGoals
        };
        fixture.homePlayer = homePlayer;
        fixture.awayPlayer = awayPlayer;
      }
    } else {
      const matchId = `match_${Date.now()}`;
      currentTournament.matches.unshift({
        id: matchId,
        fixtureId: fixture ? fixture.id : null,
        homePlayer,
        awayPlayer,
        homeTeam,
        awayTeam,
        homeGoals,
        awayGoals,
        playedAt: new Date().toISOString()
      });

      if (fixture) {
        fixture.matchId = matchId;
        fixture.homePlayer = homePlayer;
        fixture.awayPlayer = awayPlayer;
      }
    }

    StorageManager.upsert(currentTournament);
    activeMatchBox.hidden = true;
    fixtureIdInput.value = "";

    renderLeagueView();
    showToast("Resultado salvo!");
  });

  function renderLeagueFixtures() {
    const container = document.getElementById("league-fixtures-container");
    const fixtures = currentTournament.fixtures || [];
    const matchesById = {};
    (currentTournament.matches || []).forEach((m) => {
      matchesById[m.id] = m;
    });

    if (fixtures.length === 0) {
      container.innerHTML = `<div class="empty-state">Nenhum confronto agendado. Use "+ Jogo Avulso" ou "+ Returno".</div>`;
      return;
    }

    const roundsMap = new Map();
    fixtures.forEach((f) => {
      if (!roundsMap.has(f.round)) {
        roundsMap.set(f.round, []);
      }
      roundsMap.get(f.round).push(f);
    });

    container.innerHTML = "";
    roundsMap.forEach((roundFixtures, roundNum) => {
      const playedCount = roundFixtures.filter((f) => f.matchId && matchesById[f.matchId]).length;

      const groupEl = document.createElement("div");
      groupEl.className = "round-group";

      const cardsHtml = roundFixtures
        .map((f) => {
          const match = f.matchId ? matchesById[f.matchId] : null;
          const isPlayed = Boolean(match);
          const badgeText = isPlayed ? `${match.homeGoals} × ${match.awayGoals}` : "Jogar";
          const subHtml = isPlayed
            ? `<span class="inline-team-badge">
                ${TeamsCatalog.renderCrestImg(match.homeTeam, 18)} ${match.homeTeam}
                <span>×</span>
                ${TeamsCatalog.renderCrestImg(match.awayTeam, 18)} ${match.awayTeam}
              </span>`
            : "Clique para escolher times e placar";

          return `
            <button type="button" class="fixture-card ${isPlayed ? "played" : ""}" data-fixture-id="${f.id}">
              <div class="fixture-players">
                <span class="fixture-versus">${f.homePlayer} × ${f.awayPlayer}</span>
                <span class="fixture-teams-sub">${subHtml}</span>
              </div>
              <span class="fixture-badge">${badgeText}</span>
            </button>
          `;
        })
        .join("");

      groupEl.innerHTML = `
        <div class="round-group-header">
          <span class="round-group-title">Rodada ${roundNum}</span>
          <span class="muted">${playedCount}/${roundFixtures.length} concluídos</span>
        </div>
        <div class="fixtures-grid">${cardsHtml}</div>
      `;

      container.appendChild(groupEl);
    });

    container.querySelectorAll("[data-fixture-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fix = fixtures.find((f) => f.id === btn.dataset.fixtureId);
        if (fix) openLeagueFixturePanel(fix);
      });
    });
  }

  function renderLeagueView() {
    if (!currentTournament) return;

    document.getElementById("league-title").textContent = currentTournament.name;
    const matches = currentTournament.matches || [];
    document.getElementById("league-matches-count").textContent = matches.length;

    renderLeagueFixtures();

    // Tabela
    const highlights = LeagueEngine.computeHighlights(currentTournament.players, matches);
    const tbody = document.getElementById("league-standings-body");

    tbody.innerHTML = highlights.standings
      .map(
        (row, idx) => `
        <tr class="${idx === 0 && row.played > 0 ? "leader" : ""}">
          <td>${idx + 1}º</td>
          <td>${row.name}</td>
          <td><strong>${row.points}</strong></td>
          <td>${row.played}</td>
          <td>${row.wins}</td>
          <td>${row.draws}</td>
          <td>${row.losses}</td>
          <td>${row.gf}</td>
          <td>${row.ga}</td>
          <td>${row.gd > 0 ? `+${row.gd}` : row.gd}</td>
          <td>${row.pct}%</td>
        </tr>
      `
      )
      .join("");

    // Histórico com escudos
    const matchesList = document.getElementById("league-matches-list");
    if (matches.length === 0) {
      matchesList.innerHTML = `<div class="empty-state">Nenhuma partida registrada ainda.</div>`;
    } else {
      matchesList.innerHTML = matches
        .map(
          (m) => `
          <div class="match-card">
            <div class="match-side home">
              <div class="match-player">${m.homePlayer}</div>
              <div class="match-team inline-team-badge">
                <span>${m.homeTeam}</span>
                ${TeamsCatalog.renderCrestImg(m.homeTeam, 20)}
              </div>
            </div>
            <div class="match-score-pill">${m.homeGoals} × ${m.awayGoals}</div>
            <div class="match-side away">
              <div class="match-player">${m.awayPlayer}</div>
              <div class="match-team inline-team-badge">
                ${TeamsCatalog.renderCrestImg(m.awayTeam, 20)}
                <span>${m.awayTeam}</span>
              </div>
            </div>
            <button type="button" class="btn btn-danger-ghost" data-del-match="${m.id}" title="Apagar jogo">
              🗑️
            </button>
          </div>
        `
        )
        .join("");

      matchesList.querySelectorAll("[data-del-match]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delId = btn.dataset.delMatch;
          currentTournament.matches = currentTournament.matches.filter((m) => m.id !== delId);
          (currentTournament.fixtures || []).forEach((f) => {
            if (f.matchId === delId) f.matchId = null;
          });
          StorageManager.upsert(currentTournament);
          renderLeagueView();
          showToast("Partida removida.");
        });
      });
    }

    // Destaques (3 cards: Artilheiro, Melhor Defesa e Maior Goleada)
    const statsGrid = document.getElementById("league-highlights-grid");
    if (matches.length === 0) {
      statsGrid.innerHTML = `<div class="empty-state">Jogue algumas partidas para liberar os destaques!</div>`;
    } else {
      statsGrid.innerHTML = `
        <div class="stat-box">
          <div class="stat-label">🔥 Artilheiro Geral</div>
          <div class="stat-value">${highlights.bestAttack ? highlights.bestAttack.name : "-"}</div>
          <div class="stat-detail">${highlights.bestAttack ? `${highlights.bestAttack.gf} gols marcados` : ""}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">🧤 Melhor Defesa</div>
          <div class="stat-value">${highlights.bestDefense ? highlights.bestDefense.name : "-"}</div>
          <div class="stat-detail">${
            highlights.bestDefense
              ? `${(highlights.bestDefense.ga / highlights.bestDefense.played).toFixed(1)} gols sofridos por jogo`
              : ""
          }</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">💥 Maior Goleada</div>
          <div class="stat-value">${
            highlights.biggestWin
              ? `${highlights.biggestWin.homeGoals} × ${highlights.biggestWin.awayGoals}`
              : "-"
          }</div>
          <div class="stat-detail">${
            highlights.biggestWin
              ? `<span class="inline-team-badge">
                  ${TeamsCatalog.renderCrestImg(highlights.biggestWin.homeTeam, 18)}
                  ${highlights.biggestWin.homePlayer} vs ${highlights.biggestWin.awayPlayer}
                  ${TeamsCatalog.renderCrestImg(highlights.biggestWin.awayTeam, 18)}
                </span>`
              : "Sem vitórias ainda"
          }</div>
        </div>
      `;
    }
  }

  // =========================================================
  // TELA 3: MATA-MATA & MODAL DE CONFRONTO
  // =========================================================
  const koModal = document.getElementById("modal-knockout-match");
  setupTeamPicker("ko-p1-league", "ko-p1-team", "datalist-ko-p1", "btn-ko-rand-p1");
  setupTeamPicker("ko-p2-league", "ko-p2-team", "datalist-ko-p2", "btn-ko-rand-p2");

  document.getElementById("btn-ko-rand-both").addEventListener("click", () => {
    const l1 = document.getElementById("ko-p1-league").value;
    const l2 = document.getElementById("ko-p2-league").value;
    const pick1 = TeamsCatalog.getRandomTeam(l1);
    const pick2 = TeamsCatalog.getRandomTeam(l2, pick1.team);
    const t1Input = document.getElementById("ko-p1-team");
    const t2Input = document.getElementById("ko-p2-team");
    t1Input.value = pick1.team;
    t2Input.value = pick2.team;
    syncTeamInputCrest(t1Input);
    syncTeamInputCrest(t2Input);
    showToast(`🎲 ${pick1.team} × ${pick2.team}`);
  });

  function checkKnockoutPenaltiesVisibility() {
    const g1 = Number(document.getElementById("ko-p1-goals").value);
    const g2 = Number(document.getElementById("ko-p2-goals").value);
    const penBox = document.getElementById("ko-penalties-box");
    penBox.hidden = g1 !== g2;
    document.getElementById("ko-pen-error").hidden = true;
  }

  function openKnockoutMatchModal(match, roundName) {
    document.getElementById("ko-match-id").value = match.id;
    document.getElementById("ko-modal-round-title").textContent = `${roundName} • Jogo Único`;
    document.getElementById("ko-p1-name").textContent = match.p1;
    document.getElementById("ko-p2-name").textContent = match.p2;
    document.getElementById("ko-pen-p1-label").textContent = `Pênaltis (${match.p1})`;
    document.getElementById("ko-pen-p2-label").textContent = `Pênaltis (${match.p2})`;

    const t1Input = document.getElementById("ko-p1-team");
    const t2Input = document.getElementById("ko-p2-team");
    t1Input.value = match.p1Team || "";
    t2Input.value = match.p2Team || "";
    syncTeamInputCrest(t1Input);
    syncTeamInputCrest(t2Input);

    document.getElementById("ko-p1-goals").value = match.p1Goals ?? 0;
    document.getElementById("ko-p2-goals").value = match.p2Goals ?? 0;
    document.getElementById("ko-p1-pens").value = match.p1Pens ?? 0;
    document.getElementById("ko-p2-pens").value = match.p2Pens ?? 0;

    checkKnockoutPenaltiesVisibility();
    koModal.hidden = false;
  }

  document.getElementById("btn-close-ko-modal").addEventListener("click", () => {
    koModal.hidden = true;
  });

  document.getElementById("form-knockout-match").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentTournament || !currentTournament.bracket) return;

    const matchId = document.getElementById("ko-match-id").value;
    const p1Team = document.getElementById("ko-p1-team").value.trim();
    const p2Team = document.getElementById("ko-p2-team").value.trim();
    const p1Goals = Number(document.getElementById("ko-p1-goals").value);
    const p2Goals = Number(document.getElementById("ko-p2-goals").value);
    const p1Pens = Number(document.getElementById("ko-p1-pens").value);
    const p2Pens = Number(document.getElementById("ko-p2-pens").value);

    if (!p1Team || !p2Team) {
      showToast("Informe os dois times do confronto!");
      return;
    }

    if (p1Goals === p2Goals && p1Pens === p2Pens) {
      document.getElementById("ko-pen-error").hidden = false;
      return;
    }

    BracketEngine.recordMatchResult(currentTournament.bracket, matchId, {
      p1Team,
      p2Team,
      p1Goals,
      p2Goals,
      p1Pens,
      p2Pens
    });

    StorageManager.upsert(currentTournament);
    koModal.hidden = true;
    renderKnockoutView();

    if (currentTournament.bracket.champion) {
      showToast(`🏆 ${currentTournament.bracket.champion} é o campeão!`);
    } else {
      showToast("Resultado salvo! Chave atualizada.");
    }
  });

  function renderKnockoutView() {
    if (!currentTournament || !currentTournament.bracket) return;

    const bracket = currentTournament.bracket;
    document.getElementById("knockout-title").textContent = currentTournament.name;

    const statusBadge = document.getElementById("knockout-status-badge");
    if (bracket.champion) {
      statusBadge.textContent = `🏆 Campeão: ${bracket.champion}`;
      statusBadge.style.borderColor = "var(--warning)";
      statusBadge.style.color = "#fbbf24";
    } else {
      statusBadge.textContent = "Em andamento";
      statusBadge.style.borderColor = "var(--border)";
      statusBadge.style.color = "var(--text)";
    }

    const container = document.getElementById("knockout-bracket-container");
    container.innerHTML = "";

    bracket.rounds.forEach((round) => {
      const roundCol = document.createElement("div");
      roundCol.className = "bracket-round";

      const matchesHtml = round.matches
        .map((m) => {
          const isReady = Boolean(m.p1 && m.p2 && !m.isBye);
          const p1Label = m.p1 || (m.isBye ? "Folga (Bye)" : "A definir");
          const p2Label = m.p2 || (m.isBye ? "Folga (Bye)" : "A definir");

          const p1Score =
            m.p1Goals !== null
              ? m.p1Pens !== null
                ? `${m.p1Goals} (${m.p1Pens})`
                : m.p1Goals
              : "-";
          const p2Score =
            m.p2Goals !== null
              ? m.p2Pens !== null
                ? `${m.p2Goals} (${m.p2Pens})`
                : m.p2Goals
              : "-";

          const footerText = m.isBye
            ? "Avançou direto (Folga)"
            : m.winner
            ? `Vencedor: ${m.winner} (clique para editar)`
            : isReady
            ? "Clique para registrar placar"
            : "Aguardando fase anterior";

          return `
            <div class="ko-match-card ${isReady ? "playable" : ""}" data-match-id="${m.id}" data-round-name="${round.name}">
              <div class="ko-slot ${m.winner && m.winner === m.p1 ? "winner" : ""}">
                <div class="ko-slot-info">
                  <span class="ko-slot-name">${p1Label}</span>
                  ${
                    m.p1Team
                      ? `<span class="ko-slot-team inline-team-badge">${TeamsCatalog.renderCrestImg(
                          m.p1Team,
                          16
                        )} ${m.p1Team}</span>`
                      : ""
                  }
                </div>
                <span class="ko-slot-score">${p1Score}</span>
              </div>
              <div class="ko-slot ${m.winner && m.winner === m.p2 ? "winner" : ""}">
                <div class="ko-slot-info">
                  <span class="ko-slot-name">${p2Label}</span>
                  ${
                    m.p2Team
                      ? `<span class="ko-slot-team inline-team-badge">${TeamsCatalog.renderCrestImg(
                          m.p2Team,
                          16
                        )} ${m.p2Team}</span>`
                      : ""
                  }
                </div>
                <span class="ko-slot-score">${p2Score}</span>
              </div>
              <div class="ko-match-footer">${footerText}</div>
            </div>
          `;
        })
        .join("");

      roundCol.innerHTML = `
        <div class="round-title">${round.name}</div>
        <div class="round-matches">${matchesHtml}</div>
      `;

      container.appendChild(roundCol);
    });

    container.querySelectorAll(".ko-match-card.playable").forEach((card) => {
      card.addEventListener("click", () => {
        const matchId = card.dataset.matchId;
        const roundName = card.dataset.roundName;
        for (const r of bracket.rounds) {
          const found = r.matches.find((m) => m.id === matchId);
          if (found) {
            openKnockoutMatchModal(found, roundName);
            break;
          }
        }
      });
    });
  }

  // =========================================================
  // TOPBAR: VOLTAR, RESUMO WHATSAPP & PÔSTER FINAL (PNG)
  // =========================================================
  document.getElementById("btn-go-home").addEventListener("click", () => {
    switchView("home");
  });

  document.getElementById("btn-copy-whatsapp").addEventListener("click", async () => {
    if (!currentTournament) return;

    const isKo = currentTournament.mode === "knockout";
    let text = `⚽ *${currentTournament.name.toUpperCase()}* (Copas FC)\n\n`;

    if (isKo) {
      const champ = currentTournament.bracket?.champion;
      if (champ) text += `🏆 *Campeão:* ${champ}\n\n`;
      currentTournament.bracket.rounds.forEach((r) => {
        text += `*${r.name}:*\n`;
        r.matches.forEach((m) => {
          if (m.isBye) {
            text += `• ${m.winner} (Folga)\n`;
          } else if (m.winner) {
            const pens = m.p1Pens !== null ? ` (Pên: ${m.p1Pens}x${m.p2Pens})` : "";
            text += `• ${m.p1} (${m.p1Team}) ${m.p1Goals} x ${m.p2Goals} ${m.p2} (${m.p2Team})${pens}\n`;
          } else {
            text += `• ${m.p1 || "?"} x ${m.p2 || "?"} (A jogar)\n`;
          }
        });
        text += `\n`;
      });
    } else {
      const standings = LeagueEngine.computeStandings(
        currentTournament.players,
        currentTournament.matches || []
      );
      text += `📊 *Classificação:*\n`;
      standings.forEach((p, idx) => {
        text += `${idx + 1}º *${p.name}* — ${p.points} pts (${p.played}J, ${p.wins}V, SG ${p.gd})\n`;
      });
    }

    try {
      await navigator.clipboard.writeText(text.trim());
      showToast("Resumo copiado para colar no WhatsApp!");
    } catch {
      showToast("Não foi possível copiar automaticamente.");
    }
  });

  // Modal do Card Final
  const modalPoster = document.getElementById("modal-poster");
  const posterCanvas = document.getElementById("poster-canvas");

  document.getElementById("btn-open-poster").addEventListener("click", async () => {
    if (!currentTournament) return;
    await PosterGenerator.render(posterCanvas, currentTournament);
    modalPoster.hidden = false;
  });

  document.getElementById("btn-close-poster").addEventListener("click", () => {
    modalPoster.hidden = true;
  });

  document.getElementById("btn-download-poster").addEventListener("click", () => {
    if (!currentTournament) return;
    const link = document.createElement("a");
    const slug = currentTournament.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.download = `${slug || "copas-fc"}-resumo.png`;
    link.href = posterCanvas.toDataURL("image/png");
    link.click();
    showToast("Imagem PNG baixada!");
  });

  document.getElementById("btn-share-poster").addEventListener("click", () => {
    posterCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "copas-fc-resumo.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: currentTournament.name,
            text: `Resumo oficial: ${currentTournament.name}`,
            files: [file]
          });
        } catch {
          // Usuário cancelou o compartilhamento
        }
      } else {
        showToast("Use o botão 'Baixar Imagem (PNG)' para salvar e enviar!");
      }
    });
  });

  // Inicializa na tela principal
  switchView("home");
});