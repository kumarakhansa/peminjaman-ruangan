import { ValidasiDomainError } from '../errors';
import { BerkasPendukung } from './BerkasPendukung';
import { JenisBerkas, StatusTiket } from './enums';

const REGEX_NOMOR_TIKET = /^[0-9]{6}$/;

export interface DataTiketPengajuan {
  readonly nomorTiket: string;
  readonly namaKegiatan: string;
  readonly status: StatusTiket;
  readonly waktuDiajukan: Date;
  readonly nim: string;
  readonly idSlot: string;
  readonly berkas: readonly BerkasPendukung[];
}

export class TiketPengajuan {
  readonly nomorTiket: string;
  readonly namaKegiatan: string;
  readonly status: StatusTiket;
  readonly waktuDiajukan: Date;
  readonly nim: string;
  readonly idSlot: string;
  readonly berkas: readonly BerkasPendukung[];

  constructor(data: DataTiketPengajuan) {
    if (!REGEX_NOMOR_TIKET.test(data.nomorTiket)) {
      throw new ValidasiDomainError(
        `nomorTiket harus tepat 6 digit angka: "${data.nomorTiket}".`,
      );
    }
    if (data.namaKegiatan.trim().length === 0) {
      throw new ValidasiDomainError('namaKegiatan tidak boleh kosong.');
    }
    if (data.nim.trim().length === 0) {
      throw new ValidasiDomainError('nim tidak boleh kosong.');
    }
    if (data.idSlot.trim().length === 0) {
      throw new ValidasiDomainError('idSlot tidak boleh kosong.');
    }
    if (data.berkas.length !== 2) {
      throw new ValidasiDomainError('TiketPengajuan harus dilengkapi tepat 2 berkas.');
    }
    const adaKTM = data.berkas.some((b) => b.jenis === JenisBerkas.KTM);
    const adaSurat = data.berkas.some((b) => b.jenis === JenisBerkas.SURAT_PENGANTAR);
    if (!adaKTM || !adaSurat) {
      throw new ValidasiDomainError(
        'TiketPengajuan harus memiliki 1 berkas KTM dan 1 berkas SURAT_PENGANTAR.',
      );
    }

    this.nomorTiket = data.nomorTiket;
    this.namaKegiatan = data.namaKegiatan;
    this.status = data.status;
    this.waktuDiajukan = data.waktuDiajukan;
    this.nim = data.nim;
    this.idSlot = data.idSlot;
    this.berkas = [...data.berkas];
  }

  static buat(data: Omit<DataTiketPengajuan, 'status'>): TiketPengajuan {
    return new TiketPengajuan({
      ...data,
      status: StatusTiket.DIAJUKAN,
    });
  }
}
