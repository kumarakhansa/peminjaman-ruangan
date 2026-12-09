import { TiketPengajuan } from '../../domain/TiketPengajuan';
import { NomorTiketSudahAdaError } from '../../errors';
import { TiketRepository } from '../../ports/TiketRepository';

export class InMemoryTiketRepository implements TiketRepository {
  private readonly tiketMap = new Map<string, TiketPengajuan>();
  private errorSimpanBerikutnya: Error | null = null;

  aturGagalSimpan(error: Error | null): void {
    this.errorSimpanBerikutnya = error;
  }

  async simpan(tiket: TiketPengajuan): Promise<void> {
    if (this.errorSimpanBerikutnya) {
      const err = this.errorSimpanBerikutnya;
      this.errorSimpanBerikutnya = null;
      throw err;
    }
    if (this.tiketMap.has(tiket.nomorTiket)) {
      throw new NomorTiketSudahAdaError(tiket.nomorTiket);
    }
    this.tiketMap.set(tiket.nomorTiket, tiket);
  }

  async nomorSudahAda(nomor: string): Promise<boolean> {
    return this.tiketMap.has(nomor);
  }

  async cariByNomor(nomor: string): Promise<TiketPengajuan | null> {
    return this.tiketMap.get(nomor) ?? null;
  }

  async hapus(nomor: string): Promise<void> {
    this.tiketMap.delete(nomor);
  }

  async semua(): Promise<TiketPengajuan[]> {
    return Array.from(this.tiketMap.values());
  }
}
