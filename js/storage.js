const STORAGE_KEY = "copas_fc_tournaments_v1";

const StorageManager = {
  getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error("Erro ao ler campeonatos salvos:", err);
      return [];
    }
  },

  saveAll(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.error("Erro ao salvar campeonatos:", err);
    }
  },

  getById(id) {
    return this.getAll().find((t) => t.id === id) || null;
  },

  upsert(tournament) {
    const list = this.getAll();
    const index = list.findIndex((t) => t.id === tournament.id);
    const updated = {
      ...tournament,
      updatedAt: new Date().toISOString()
    };

    if (index >= 0) {
      list[index] = updated;
    } else {
      list.unshift(updated);
    }

    this.saveAll(list);
    return updated;
  },

  remove(id) {
    const filtered = this.getAll().filter((t) => t.id !== id);
    this.saveAll(filtered);
  }
};