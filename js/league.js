const LeagueEngine = {
  /**
   * Gera a tabela de confrontos (Round-Robin) dividida em rodadas.
   * Funciona para qualquer número de jogadores (pares ou ímpares).
   */
  generateFixtures(players, startRound = 1, invertHomeAway = false) {
    if (!players || players.length < 2) return [];

    const list = [...players];
    // Se for número ímpar de jogadores, adiciona um marcador de folga
    if (list.length % 2 !== 0) {
      list.push(null);
    }

    const numPlayers = list.length;
    const totalRounds = numPlayers - 1;
    const half = numPlayers / 2;
    const fixtures = [];

    const rotating = [...list];

    for (let r = 0; r < totalRounds; r++) {
      const roundNumber = startRound + r;

      for (let i = 0; i < half; i++) {
        const p1 = rotating[i];
        const p2 = rotating[numPlayers - 1 - i];

        // Ignora o confronto com "null" (quem folga na rodada)
        if (p1 && p2) {
          const homePlayer = invertHomeAway ? p2 : p1;
          const awayPlayer = invertHomeAway ? p1 : p2;

          fixtures.push({
            id: `fix_r${roundNumber}_${i}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            round: roundNumber,
            homePlayer,
            awayPlayer,
            matchId: null // Preenchido quando o jogo for disputado
          });
        }
      }

      // Rotaciona mantendo o primeiro jogador fixo (algoritmo clássico de tabela)
      const last = rotating.pop();
      rotating.splice(1, 0, last);
    }

    return fixtures;
  },

  /**
   * Calcula a tabela de classificação completa a partir dos jogadores e partidas.
   */
  computeStandings(players, matches) {
    const map = {};

    players.forEach((name) => {
      map[name] = {
        name,
        points: 0,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        pct: 0
      };
    });

    matches.forEach((m) => {
      if (!map[m.homePlayer]) {
        map[m.homePlayer] = {
          name: m.homePlayer,
          points: 0,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pct: 0
        };
      }
      if (!map[m.awayPlayer]) {
        map[m.awayPlayer] = {
          name: m.awayPlayer,
          points: 0,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pct: 0
        };
      }

      const home = map[m.homePlayer];
      const away = map[m.awayPlayer];
      const hg = Number(m.homeGoals);
      const ag = Number(m.awayGoals);

      home.played += 1;
      away.played += 1;
      home.gf += hg;
      home.ga += ag;
      away.gf += ag;
      away.ga += hg;

      if (hg > ag) {
        home.wins += 1;
        home.points += 3;
        away.losses += 1;
      } else if (ag > hg) {
        away.wins += 1;
        away.points += 3;
        home.losses += 1;
      } else {
        home.draws += 1;
        away.draws += 1;
        home.points += 1;
        away.points += 1;
      }
    });

    const list = Object.values(map).map((row) => {
      row.gd = row.gf - row.ga;
      row.pct = row.played > 0 ? Math.round((row.points / (row.played * 3)) * 100) : 0;
      return row;
    });

    list.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.name.localeCompare(b.name);
    });

    return list;
  },

  /**
   * Calcula estatísticas e prêmios da resenha (funciona tanto para Liga quanto para Mata-Mata).
   */
  computeHighlights(players, matches) {
    const standings = this.computeStandings(players, matches);
    const activePlayers = standings.filter((p) => p.played > 0);

    if (matches.length === 0 || activePlayers.length === 0) {
      return {
        standings,
        bestAttack: null,
        bestDefense: null,
        biggestWin: null,
        mostUsedTeam: null,
        totalGoals: 0,
        avgGoals: 0
      };
    }

    const bestAttack = [...activePlayers].sort((a, b) => {
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.played - b.played;
    })[0];

    const bestDefense = [...activePlayers].sort((a, b) => {
      const avgA = a.ga / a.played;
      const avgB = b.ga / b.played;
      if (avgA !== avgB) return avgA - avgB;
      return b.played - a.played;
    })[0];

    let biggestWin = null;
    let maxDiff = -1;

    const teamCounts = {};
    let totalGoals = 0;

    matches.forEach((m) => {
      const hg = Number(m.homeGoals);
      const ag = Number(m.awayGoals);
      totalGoals += hg + ag;

      if (m.homeTeam) {
        teamCounts[m.homeTeam] = (teamCounts[m.homeTeam] || 0) + 1;
      }
      if (m.awayTeam) {
        teamCounts[m.awayTeam] = (teamCounts[m.awayTeam] || 0) + 1;
      }

      const diff = Math.abs(hg - ag);
      if (diff > maxDiff) {
        maxDiff = diff;
        biggestWin = m;
      }
    });

    const sortedTeams = Object.entries(teamCounts).sort((a, b) => b[1] - a[1]);
    const mostUsedTeam = sortedTeams.length > 0 ? { team: sortedTeams[0][0], count: sortedTeams[0][1] } : null;

    return {
      standings,
      bestAttack,
      bestDefense,
      biggestWin: maxDiff > 0 ? biggestWin : null,
      mostUsedTeam,
      totalGoals,
      avgGoals: (totalGoals / matches.length).toFixed(1)
    };
  }
};