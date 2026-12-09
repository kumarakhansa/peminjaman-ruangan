import { MAKS_PERCOBAAN_NOMOR_TIKET } from '../config';
import { BerkasPendukung } from '../domain/BerkasPendukung';
import { TiketPengajuan } from '../domain/TiketPengajuan';
import { GagalGenerateNomorTiketError, NomorTiketSudahAdaError } from '../errors';
import { Clock } from '../ports/Clock';
import { RandomSource } from '../ports/RandomSource';
import { TiketRepository } from '../ports/TiketRepository';

export interface DataBuatTiket {
  readonly nomorTiket: string;
  readonly nim: string;
  readonly idSlot: string;
  readonly namaKegiatan: string;
  readonly berkas: BerkasPendukung[];
}

export class TiketService {
  constructor(
    private readonly tiketRepo: TiketRepository,
    private readonly randomSource: RandomSource,
    private readonly clock: Clock,
  ) {}

  async generateNomorTiket(): Promise<string> {
    for (let percobaan = 0; percobaan < MAKS_PERCOBAAN_NOMOR_TIKET; percobaan += 1) {
      const angka = this.randomSource.angka6Digit();
      const nomor = String(angka).padStart(6, '0');
      const sudahAda = await this.tiketRepo.nomorSudahAda(nomor);
      if (!sudahAda) {
        return nomor;
      }
    }
    throw new GagalGenerateNomorTiketError(MAKS_PERCOBAAN_NOMOR_TIKET);
  }

  async buatTiket(data: DataBuatTiket): Promise<TiketPengajuan> {
    if (await this.tiketRepo.nomorSudahAda(data.nomorTiket)) {
      throw new NomorTiketSudahAdaError(data.nomorTiket);
    }

    const tiket = TiketPengajuan.buat({
      nomorTiket: data.nomorTiket,
      nim: data.nim,
      idSlot: data.idSlot,
      namaKegiatan: data.namaKegiatan,
      berkas: data.berkas,
      waktuDiajukan: this.clock.sekarang(),
    });

    await this.tiketRepo.simpan(tiket);
    return tiket;
  }

  async hapusTiket(nomorTiket: string): Promise<void> {
    await this.tiketRepo.hapus(nomorTiket);
  }
}
