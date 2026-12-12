const PosterGenerator = {
  loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  },

  /**
   * Desenha o card/pôster final do campeonato no canvas fornecido.
   */
  async render(canvas, tournament) {
    if (!canvas || !tournament) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const isKnockout = tournament.mode === "knockout";
    const matches = isKnockout
      ? BracketEngine.extractPlayedMatches(tournament.bracket)
      : tournament.matches || [];

    const highlights = LeagueEngine.computeHighlights(tournament.players, matches);
    const standings = highlights.standings;

    // Pré-carrega escudos oficiais da maior goleada (se existir)
    let winHomeCrest = null;
    let winAwayCrest = null;
    if (highlights.biggestWin) {
      [winHomeCrest, winAwayCrest] = await Promise.all([
        this.loadImage(TeamsCatalog.getCrestDataUrl(highlights.biggestWin.homeTeam)),
        this.loadImage(TeamsCatalog.getCrestDataUrl(highlights.biggestWin.awayTeam))
      ]);
    }

    // Determina Campeão / Líder
    let championName = "Em disputa";
    let runnerUpName = "";

    if (isKnockout) {
      if (tournament.bracket?.champion) {
        championName = tournament.bracket.champion;
        const rounds = tournament.bracket.rounds || [];
        const finalMatch = rounds[rounds.length - 1]?.matches?.[0];
        if (finalMatch && finalMatch.winner) {
          runnerUpName = finalMatch.winner === finalMatch.p1 ? finalMatch.p2 : finalMatch.p1;
        }
      }
    } else if (standings.length > 0 && matches.length > 0) {
      championName = standings[0].name;
      if (standings.length > 1) {
        runnerUpName = standings[1].name;
      }
    }

    // 1. Fundo Gradiente Escuro
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#090d16");
    bgGrad.addColorStop(0.5, "#111928");
    bgGrad.addColorStop(1, "#071318");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Brilho no topo
    const glowGrad = ctx.createRadialGradient(W / 2, 140, 20, W / 2, 140, 420);
    glowGrad.addColorStop(0, "rgba(16, 185, 129, 0.22)");
    glowGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, 550);

    // Moldura externa
    ctx.strokeStyle = "#263248";
    ctx.lineWidth = 4;
    this.roundRect(ctx, 24, 24, W - 48, H - 48, 24, false, true);

    // 2. Cabeçalho
    ctx.fillStyle = "#10b981";
    ctx.font = "800 22px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚽ COPAS FC • RESUMO OFICIAL", W / 2, 82);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 46px Inter, sans-serif";
    ctx.fillText(this.truncate(tournament.name.toUpperCase(), 26), W / 2, 140);

    const dateStr = new Date(tournament.createdAt || Date.now()).toLocaleDateString("pt-BR");
    const modeLabel = isKnockout ? "MATA-MATA" : "PONTOS CORRIDOS";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 20px Inter, sans-serif";
    ctx.fillText(`${modeLabel}  •  ${dateStr}  •  ${matches.length} JOGOS`, W / 2, 178);

    // 3. Card Central do Campeão
    const champBoxY = 215;
    const champBoxH = 200;
    const champGrad = ctx.createLinearGradient(60, champBoxY, W - 60, champBoxY + champBoxH);
    champGrad.addColorStop(0, "rgba(245, 158, 11, 0.18)");
    champGrad.addColorStop(1, "rgba(16, 185, 129, 0.14)");
    ctx.fillStyle = champGrad;
    this.roundRect(ctx, 60, champBoxY, W - 120, champBoxH, 20, true, false);

    ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = 2;
    this.roundRect(ctx, 60, champBoxY, W - 120, champBoxH, 20, false, true);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 20px Inter, sans-serif";
    ctx.fillText(isKnockout ? "🏆 GRANDE CAMPEÃO" : "🏆 LÍDER / CAMPEÃO", W / 2, champBoxY + 46);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 54px Inter, sans-serif";
    ctx.fillText(this.truncate(championName, 20), W / 2, champBoxY + 114);

    if (runnerUpName) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 21px Inter, sans-serif";
      ctx.fillText(`🥈 Vice-campeão: ${runnerUpName}`, W / 2, champBoxY + 162);
    }

    // 4. Grid de 3 Destaques
    const gridTop = 445;
    const gap = 16;
    const cardW = (W - 120 - gap * 2) / 3;
    const cardH = 165;

    const awards = [
      {
        title: "🔥 ARTILHEIRO",
        value: highlights.bestAttack ? highlights.bestAttack.name : "-",
        sub: highlights.bestAttack ? `${highlights.bestAttack.gf} gols marcados` : "Sem dados"
      },
      {
        title: "🧤 MELHOR DEFESA",
        value: highlights.bestDefense ? highlights.bestDefense.name : "-",
        sub: highlights.bestDefense
          ? `${(highlights.bestDefense.ga / highlights.bestDefense.played).toFixed(1)} sofridos/jogo`
          : "Sem dados"
      },
      {
        title: "💥 MAIOR GOLEADA",
        value: highlights.biggestWin
          ? `${highlights.biggestWin.homeGoals} × ${highlights.biggestWin.awayGoals}`
          : "-",
        sub: highlights.biggestWin
          ? `${highlights.biggestWin.homePlayer} vs ${highlights.biggestWin.awayPlayer}`
          : "Sem vitórias",
        hasCrests: Boolean(highlights.biggestWin)
      }
    ];

    awards.forEach((item, idx) => {
      const x = 60 + idx * (cardW + gap);
      const y = gridTop;

      ctx.fillStyle = "#162032";
      this.roundRect(ctx, x, y, cardW, cardH, 16, true, false);
      ctx.strokeStyle = "#263248";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, x, y, cardW, cardH, 16, false, true);

      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 15px Inter, sans-serif";
      ctx.fillText(item.title, x + cardW / 2, y + 34);

      if (item.hasCrests && winHomeCrest && winAwayCrest) {
        const centerX = x + cardW / 2;
        ctx.drawImage(winHomeCrest, centerX - 82, y + 52, 36, 36);
        ctx.fillStyle = "#10b981";
        ctx.font = "800 28px Inter, sans-serif";
        ctx.fillText(item.value, centerX, y + 81);
        ctx.drawImage(winAwayCrest, centerX + 46, y + 52, 36, 36);
      } else {
        ctx.fillStyle = "#10b981";
        ctx.font = "800 28px Inter, sans-serif";
        ctx.fillText(this.truncate(item.value, 14), x + cardW / 2, y + 84);
      }

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 16px Inter, sans-serif";
      ctx.fillText(this.truncate(item.sub, 23), x + cardW / 2, y + 132);
    });

    // 5. Tabela Resumida de Desempenho Individual
    const tableTop = 640;
    const tableH = 460;
    ctx.fillStyle = "#162032";
    this.roundRect(ctx, 60, tableTop, W - 120, tableH, 18, true, false);
    ctx.strokeStyle = "#263248";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 60, tableTop, W - 120, tableH, 18, false, true);

    ctx.textAlign = "left";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 20px Inter, sans-serif";
    ctx.fillText("DESEMPENHO INDIVIDUAL", 86, tableTop + 40);

    const headerY = tableTop + 78;
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 16px Inter, sans-serif";
    ctx.fillText("#   JOGADOR", 86, headerY);
    ctx.textAlign = "center";
    ctx.fillText("J", 470, headerY);
    ctx.fillText("V", 535, headerY);
    ctx.fillText("E", 600, headerY);
    ctx.fillText("D", 665, headerY);
    ctx.fillText("GP", 735, headerY);
    ctx.fillText("SG", 805, headerY);

    ctx.strokeStyle = "#263248";
    ctx.beginPath();
    ctx.moveTo(80, headerY + 14);
    ctx.lineTo(W - 80, headerY + 14);
    ctx.stroke();

    const maxRows = Math.min(standings.length, 8);
    for (let i = 0; i < maxRows; i++) {
      const p = standings[i];
      const rowY = headerY + 48 + i * 42;

      ctx.textAlign = "left";
      ctx.fillStyle = i === 0 ? "#fbbf24" : "#f1f5f9";
      ctx.font = i === 0 ? "800 19px Inter, sans-serif" : "600 19px Inter, sans-serif";
      ctx.fillText(`${i + 1}º  ${this.truncate(p.name, 18)}`, 86, rowY);

      ctx.textAlign = "center";
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 18px Inter, sans-serif";
      ctx.fillText(String(p.played), 470, rowY);
      ctx.fillText(String(p.wins), 535, rowY);
      ctx.fillText(String(p.draws), 600, rowY);
      ctx.fillText(String(p.losses), 665, rowY);
      ctx.fillText(String(p.gf), 735, rowY);
      const sgText = p.gd > 0 ? `+${p.gd}` : String(p.gd);
      ctx.fillText(sgText, 805, rowY);
    }

    // 6. Rodapé
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    ctx.font = "600 17px Inter, sans-serif";
    ctx.fillText("Gerado em Copas FC • A resenha registrada", W / 2, H - 46);
  },

  roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  },

  truncate(str, max) {
    if (!str) return "";
    return str.length > max ? `${str.slice(0, max - 1)}…` : str;
  }
};