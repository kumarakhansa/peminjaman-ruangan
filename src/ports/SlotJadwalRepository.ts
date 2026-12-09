import { SlotJadwal } from '../domain/SlotJadwal';
import { TanggalISO } from '../domain/waktu';

export interface SlotJadwalRepository {
  /** Mengembalikan hanya slot persisten (DIKUNCI/TERPAKAI). */
  cariByRuanganDanTanggal(idRuangan: string, tanggal: TanggalISO): Promise<SlotJadwal[]>;
  /** ATOMIK: periksa irisan lalu simpan dalam satu operasi. false bila beririsan dengan slot persisten. */
  simpanJikaTidakBentrok(slot: SlotJadwal): Promise<boolean>;
  hapus(idSlot: string): Promise<void>;
}
