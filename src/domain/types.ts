import { JamHHmm, TanggalISO } from './waktu';

export interface BerkasUnggahan {
  readonly namaFile: string;
  readonly mimeType: string;
  readonly ukuranByte: number;
  readonly isi: Uint8Array;
}

export interface DataPengajuan {
  readonly sessionSSO: string;
  readonly idRuangan: string;
  readonly tanggal: TanggalISO;
  readonly jamMulai: JamHHmm;
  readonly jamSelesai: JamHHmm;
  readonly namaKegiatan: string;
  readonly berkasKTM: BerkasUnggahan | null;
  readonly berkasSuratPengantar: BerkasUnggahan | null;
}
