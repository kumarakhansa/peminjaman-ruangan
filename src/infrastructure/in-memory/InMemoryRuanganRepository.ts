import { Ruangan } from '../../domain/Ruangan';
import { RuanganRepository } from '../../ports/RuanganRepository';

export class InMemoryRuanganRepository implements RuanganRepository {
  private readonly ruanganMap = new Map<string, Ruangan>();

  constructor(daftarAwal: Ruangan[] = []) {
    for (const ruangan of daftarAwal) {
      this.ruanganMap.set(ruangan.idRuangan, ruangan);
    }
  }

  async semua(): Promise<Ruangan[]> {
    return Array.from(this.ruanganMap.values());
  }

  async cariById(id: string): Promise<Ruangan | null> {
    return this.ruanganMap.get(id) ?? null;
  }
}
