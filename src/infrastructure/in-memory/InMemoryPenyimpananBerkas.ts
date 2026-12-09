import { JenisBerkas } from '../../domain/enums';
import { BerkasUnggahan } from '../../domain/types';
import { PenyimpananBerkas } from '../../ports/PenyimpananBerkas';

export interface BerkasTersimpan {
  readonly berkas: BerkasUnggahan;
  readonly jenis: JenisBerkas;
}

export class InMemoryPenyimpananBerkas implements PenyimpananBerkas {
  private readonly berkasMap = new Map<string, BerkasTersimpan>();
  private penghitung = 0;
  private panggilanSimpan = 0;
  private gagalPadaPanggilanKe: number | null = null;

  aturGagalPadaSimpanKe(panggilanKe: number | null): void {
    this.gagalPadaPanggilanKe = panggilanKe;
    this.panggilanSimpan = 0;
  }

  async simpan(berkas: BerkasUnggahan, jenis: JenisBerkas): Promise<string> {
    this.panggilanSimpan += 1;
    if (this.gagalPadaPanggilanKe !== null && this.panggilanSimpan === this.gagalPadaPanggilanKe) {
      throw new Error('Simulasi kegagalan penyimpanan berkas.');
    }

    this.penghitung += 1;
    const lokasi = `in-memory://${jenis.toLowerCase()}/${this.penghitung}-${berkas.namaFile}`;
    this.berkasMap.set(lokasi, { berkas, jenis });
    return lokasi;
  }

  async hapus(lokasi: string): Promise<void> {
    this.berkasMap.delete(lokasi);
  }

  daftarLokasi(): string[] {
    return Array.from(this.berkasMap.keys());
  }

  jumlahTersimpan(): number {
    return this.berkasMap.size;
  }
}
