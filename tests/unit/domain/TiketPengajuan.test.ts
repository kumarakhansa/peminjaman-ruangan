import { describe, expect, it } from 'vitest';
import { JenisBerkas, StatusSlot, StatusTiket } from '../../../src/domain/enums';
import {
  buatBerkasKTM,
  buatBerkasSurat,
  buatTiket,
  FIXTURE_WAKTU_SEKARANG,
} from '../../helpers/builders';

describe('Domain: TiketPengajuan dan Enum', () => {
  it('T-01: TiketPengajuan.buat menghasilkan status DIAJUKAN dan menyimpan waktuDiajukan', () => {
    const tiket = buatTiket({ waktuDiajukan: FIXTURE_WAKTU_SEKARANG });
    expect(tiket.status).toBe(StatusTiket.DIAJUKAN);
    expect(tiket.waktuDiajukan).toEqual(FIXTURE_WAKTU_SEKARANG);
  });

  it('T-02: nomorTiket selain 6 digit ditolak; "000042" diterima', () => {
    expect(() => buatTiket({ nomorTiket: '12345' })).toThrow();
    expect(() => buatTiket({ nomorTiket: '1234567' })).toThrow();
    expect(() => buatTiket({ nomorTiket: '12345a' })).toThrow();

    const tiketNolDepan = buatTiket({ nomorTiket: '000042' });
    expect(tiketNolDepan.nomorTiket).toBe('000042');
  });

  it('T-03: berkas selain tepat 2 elemen ditolak', () => {
    expect(() => buatTiket({ berkas: [] })).toThrow();
    expect(() => buatTiket({ berkas: [buatBerkasKTM()] })).toThrow();
    expect(() =>
      buatTiket({
        berkas: [buatBerkasKTM(), buatBerkasSurat(), buatBerkasKTM({ idBerkas: 'BRK-3' })],
      }),
    ).toThrow();
  });

  it('T-04: dua berkas KTM tanpa surat atau dua SURAT_PENGANTAR ditolak', () => {
    expect(() =>
      buatTiket({
        berkas: [buatBerkasKTM({ idBerkas: 'K1' }), buatBerkasKTM({ idBerkas: 'K2' })],
      }),
    ).toThrow();

    expect(() =>
      buatTiket({
        berkas: [buatBerkasSurat({ idBerkas: 'S1' }), buatBerkasSurat({ idBerkas: 'S2' })],
      }),
    ).toThrow();
  });

  it('T-05: namaKegiatan kosong atau hanya spasi ditolak', () => {
    expect(() => buatTiket({ namaKegiatan: '' })).toThrow();
    expect(() => buatTiket({ namaKegiatan: '   \t\n ' })).toThrow();
  });

  it('T-06: nilai enum StatusSlot, StatusTiket, dan JenisBerkas persis sesuai diagram', () => {
    expect(Object.values(StatusSlot)).toEqual(['KOSONG', 'DIKUNCI', 'TERPAKAI']);
    expect(Object.values(StatusTiket)).toEqual(['DIAJUKAN', 'TERVERIFIKASI', 'DISETUJUI']);
    expect(Object.values(JenisBerkas)).toEqual(['KTM', 'SURAT_PENGANTAR']);
  });
});
