import { BerkasPendukung } from '../../src/domain/BerkasPendukung';
import { JenisBerkas, StatusSlot } from '../../src/domain/enums';
import { Mahasiswa } from '../../src/domain/Mahasiswa';
import { Ruangan } from '../../src/domain/Ruangan';
import { SlotJadwal } from '../../src/domain/SlotJadwal';
import { TiketPengajuan } from '../../src/domain/TiketPengajuan';

export const FIXTURE_ID_RUANGAN = 'R-01';
export const FIXTURE_TANGGAL = '2026-12-15';
export const FIXTURE_WAKTU_SEKARANG = new Date('2026-12-09T08:00:00+07:00');
export const FIXTURE_NIM_VALID = '235150200111001';
export const UKURAN_500_KB = 500 * 1024;

export interface BerkasUnggahanBuilder {
  namaFile: string;
  mimeType: string;
  ukuranByte: number;
  isi: Uint8Array;
}

export function buatMahasiswa(override: Partial<{ nim: string; nama: string; email: string }> = {}): Mahasiswa {
  return new Mahasiswa({
    nim: override.nim ?? FIXTURE_NIM_VALID,
    nama: override.nama ?? 'Budi Santoso',
    email: override.email ?? 'budi@student.ub.ac.id',
  });
}

export function buatRuangan(
  override: Partial<{ idRuangan: string; namaRuangan: string; kapasitas: number; fasilitas: string }> = {},
): Ruangan {
  return new Ruangan({
    idRuangan: override.idRuangan ?? FIXTURE_ID_RUANGAN,
    namaRuangan: override.namaRuangan ?? 'Ruang Sidang 1',
    kapasitas: override.kapasitas ?? 40,
    fasilitas: override.fasilitas ?? 'Proyektor, AC, Papan Tulis',
  });
}

export function buatSlotJadwal(
  override: Partial<{
    idSlot: string;
    idRuangan: string;
    tanggal: string;
    jamMulai: string;
    jamSelesai: string;
    status: StatusSlot;
  }> = {},
): SlotJadwal {
  return new SlotJadwal({
    idSlot: override.idSlot ?? 'SLOT-1',
    idRuangan: override.idRuangan ?? FIXTURE_ID_RUANGAN,
    tanggal: override.tanggal ?? FIXTURE_TANGGAL,
    jamMulai: override.jamMulai ?? '09:00',
    jamSelesai: override.jamSelesai ?? '11:00',
    status: override.status ?? StatusSlot.KOSONG,
  });
}

export function buatBerkasKTM(
  override: Partial<{
    idBerkas: string;
    namaFile: string;
    formatFile: string;
    ukuranByte: number;
    lokasiPenyimpanan: string;
  }> = {},
): BerkasPendukung {
  return new BerkasPendukung({
    idBerkas: override.idBerkas ?? 'BRK-KTM-1',
    jenis: JenisBerkas.KTM,
    namaFile: override.namaFile ?? 'ktm.jpg',
    formatFile: override.formatFile ?? 'jpg',
    ukuranByte: override.ukuranByte ?? UKURAN_500_KB,
    lokasiPenyimpanan: override.lokasiPenyimpanan ?? 'in-memory://ktm/1',
  });
}

export function buatBerkasSurat(
  override: Partial<{
    idBerkas: string;
    namaFile: string;
    formatFile: string;
    ukuranByte: number;
    lokasiPenyimpanan: string;
  }> = {},
): BerkasPendukung {
  return new BerkasPendukung({
    idBerkas: override.idBerkas ?? 'BRK-SURAT-1',
    jenis: JenisBerkas.SURAT_PENGANTAR,
    namaFile: override.namaFile ?? 'surat.pdf',
    formatFile: override.formatFile ?? 'pdf',
    ukuranByte: override.ukuranByte ?? UKURAN_500_KB,
    lokasiPenyimpanan: override.lokasiPenyimpanan ?? 'in-memory://surat/1',
  });
}

export function buatUnggahanKTM(override: Partial<BerkasUnggahanBuilder> = {}): BerkasUnggahanBuilder {
  return {
    namaFile: override.namaFile ?? 'ktm.jpg',
    mimeType: override.mimeType ?? 'image/jpeg',
    ukuranByte: override.ukuranByte ?? UKURAN_500_KB,
    isi: override.isi ?? new Uint8Array([0xff, 0xd8, 0xff]),
  };
}

export function buatUnggahanSurat(override: Partial<BerkasUnggahanBuilder> = {}): BerkasUnggahanBuilder {
  return {
    namaFile: override.namaFile ?? 'surat.pdf',
    mimeType: override.mimeType ?? 'application/pdf',
    ukuranByte: override.ukuranByte ?? UKURAN_500_KB,
    isi: override.isi ?? new Uint8Array([0x25, 0x50, 0x44, 0x46]),
  };
}

export function buatTiket(
  override: Partial<{
    nomorTiket: string;
    namaKegiatan: string;
    waktuDiajukan: Date;
    nim: string;
    idSlot: string;
    berkas: BerkasPendukung[];
  }> = {},
): TiketPengajuan {
  return TiketPengajuan.buat({
    nomorTiket: override.nomorTiket ?? '123456',
    namaKegiatan: override.namaKegiatan ?? 'Rapat Koordinasi BEM',
    waktuDiajukan: override.waktuDiajukan ?? FIXTURE_WAKTU_SEKARANG,
    nim: override.nim ?? FIXTURE_NIM_VALID,
    idSlot: override.idSlot ?? 'SLOT-1',
    berkas: override.berkas ?? [buatBerkasKTM(), buatBerkasSurat()],
  });
}
