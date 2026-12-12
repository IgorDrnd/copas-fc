const BracketEngine = {
  /**
   * Retorna o nome da fase com base na quantidade de jogos da rodada.
   */
  getRoundName(matchCount, isFirstRoundWithByes = false) {
    if (matchCount === 1) return "Final";
    if (matchCount === 2) return "Semifinais";
    if (matchCount === 4) return "Quartas de Final";
    if (matchCount === 8) return "Oitavas de Final";
    return isFirstRoundWithByes ? "Fase Preliminar" : `Fase de ${matchCount * 2}`;
  },

  /**
   * Embaralha um array (Fisher-Yates).
   */
  shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  /**
   * Cria a estrutura completa de rodadas e confrontos do mata-mata.
   * @param {string[]} players - Lista de participantes
   * @param {'auto'|'manual'} drawType - Modo de formação
   * @param {Array<[string|null, string|null]>} manualPairs - Pares manuais (opcional)
   */
  createBracket(players, drawType = "auto", manualPairs = []) {
    const count = players.length;
    // Próxima potência de 2 (2, 4, 8, 16...)
    let bracketSize = 2;
    while (bracketSize < count) {
      bracketSize *= 2;
    }

    const totalRounds = Math.log2(bracketSize);
    const numByes = bracketSize - count;
    const firstRoundMatchesCount = bracketSize / 2;

    // Monta os pares da 1ª rodada
    let firstRoundPairs = [];

    if (drawType === "manual" && manualPairs.length === firstRoundMatchesCount) {
      firstRoundPairs = manualPairs;
    } else {
      const shuffled = this.shuffle(players);
      const byePlayers = shuffled.slice(0, numByes);
      const playingPlayers = shuffled.slice(numByes);

      // Jogos reais da 1ª rodada
      for (let i = 0; i < playingPlayers.length; i += 2) {
        firstRoundPairs.push([playingPlayers[i], playingPlayers[i + 1]]);
      }

      // Confrontos com folga (Bye)
      byePlayers.forEach((p) => {
        firstRoundPairs.push([p, null]);
      });

      // Mistura a posição das folgas na chave para ficar equilibrado
      firstRoundPairs = this.shuffle(firstRoundPairs);
    }

    const rounds = [];

    // Cria todas as rodadas vazias primeiro
    for (let r = 0; r < totalRounds; r++) {
      const matchesInRound = bracketSize / Math.pow(2, r + 1);
      const roundMatches = [];

      for (let m = 0; m < matchesInRound; m++) {
        roundMatches.push({
          id: `r${r}_m${m}`,
          roundIndex: r,
          matchIndex: m,
          p1: null,
          p2: null,
          p1Team: "",
          p2Team: "",
          p1Goals: null,
          p2Goals: null,
          p1Pens: null,
          p2Pens: null,
          winner: null,
          isBye: false
        });
      }

      rounds.push({
        name: this.getRoundName(matchesInRound, r === 0 && numByes > 0),
        matches: roundMatches
      });
    }

    // Preenche a 1ª rodada com os pares sorteados/definidos
    firstRoundPairs.forEach(([p1, p2], idx) => {
      const match = rounds[0].matches[idx];
      match.p1 = p1 || null;
      match.p2 = p2 || null;

      // Se um dos lados for vazio (Bye), o outro avança automaticamente
      if (match.p1 && !match.p2) {
        match.winner = match.p1;
        match.isBye = true;
      } else if (!match.p1 && match.p2) {
        match.winner = match.p2;
        match.isBye = true;
      }
    });

    // Propaga quem ganhou por Bye para a 2ª rodada
    this.propagateWinners(rounds);

    return {
      rounds,
      champion: this.getChampion(rounds)
    };
  },

  /**
   * Propaga automaticamente os vencedores de cada jogo para o slot correto da próxima fase.
   */
  propagateWinners(rounds) {
    for (let r = 0; r < rounds.length - 1; r++) {
      const currentMatches = rounds[r].matches;
      const nextMatches = rounds[r + 1].matches;

      currentMatches.forEach((match, idx) => {
        const nextMatch = nextMatches[Math.floor(idx / 2)];
        const isTopSlot = idx % 2 === 0;

        if (isTopSlot) {
          nextMatch.p1 = match.winner || null;
        } else {
          nextMatch.p2 = match.winner || null;
        }
      });
    }
  },

  /**
   * Registra o placar de uma partida do mata-mata e avança o vencedor.
   */
  recordMatchResult(bracket, matchId, payload) {
    const { p1Team, p2Team, p1Goals, p2Goals, p1Pens, p2Pens } = payload;

    let targetMatch = null;
    for (const round of bracket.rounds) {
      const found = round.matches.find((m) => m.id === matchId);
      if (found) {
        targetMatch = found;
        break;
      }
    }

    if (!targetMatch || !targetMatch.p1 || !targetMatch.p2) {
      return bracket;
    }

    const g1 = Number(p1Goals);
    const g2 = Number(p2Goals);
    let winner = null;

    if (g1 > g2) {
      winner = targetMatch.p1;
    } else if (g2 > g1) {
      winner = targetMatch.p2;
    } else {
      const pen1 = Number(p1Pens);
      const pen2 = Number(p2Pens);
      winner = pen1 > pen2 ? targetMatch.p1 : targetMatch.p2;
    }

    targetMatch.p1Team = p1Team;
    targetMatch.p2Team = p2Team;
    targetMatch.p1Goals = g1;
    targetMatch.p2Goals = g2;
    targetMatch.p1Pens = g1 === g2 ? Number(p1Pens) : null;
    targetMatch.p2Pens = g1 === g2 ? Number(p2Pens) : null;
    targetMatch.winner = winner;

    this.propagateWinners(bracket.rounds);
    bracket.champion = this.getChampion(bracket.rounds);

    return bracket;
  },

  getChampion(rounds) {
    if (!rounds || rounds.length === 0) return null;
    const finalRound = rounds[rounds.length - 1];
    return finalRound.matches[0]?.winner || null;
  },

  /**
   * Extrai todas as partidas já jogadas no mata-mata no mesmo formato da Liga
   * para gerar estatísticas gerais e o pôster final.
   */
  extractPlayedMatches(bracket) {
    const played = [];
    if (!bracket || !bracket.rounds) return played;

    bracket.rounds.forEach((round) => {
      round.matches.forEach((m) => {
        if (!m.isBye && m.winner && m.p1Goals !== null && m.p2Goals !== null) {
          played.push({
            homePlayer: m.p1,
            awayPlayer: m.p2,
            homeTeam: m.p1Team,
            awayTeam: m.p2Team,
            homeGoals: m.p1Goals,
            awayGoals: m.p2Goals,
            homePens: m.p1Pens,
            awayPens: m.p2Pens,
            roundName: round.name
          });
        }
      });
    });

    return played;
  }
};