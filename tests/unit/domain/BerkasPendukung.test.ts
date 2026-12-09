import { describe, expect, it } from 'vitest';
import { JenisBerkas } from '../../../src/domain/enums';
import { buatBerkasKTM } from '../../helpers/builders';

describe('Domain: BerkasPendukung', () => {
  it('B-01: BerkasPendukung valid dapat dibuat', () => {
    const berkas = buatBerkasKTM();
    expect(berkas.jenis).toBe(JenisBerkas.KTM);
    expect(berkas.namaFile).toBe('ktm.jpg');
    expect(berkas.formatFile).toBe('jpg');
    expect(berkas.ukuranByte).toBe(500 * 1024);
  });

  it('B-02: ukuranByte negatif atau non-integer ditolak', () => {
    expect(() => buatBerkasKTM({ ukuranByte: -1 })).toThrow();
    expect(() => buatBerkasKTM({ ukuranByte: 1024.5 })).toThrow();
  });

  it('menolak namaFile, idBerkas, formatFile, atau lokasiPenyimpanan kosong', () => {
    expect(() => buatBerkasKTM({ namaFile: '  ' })).toThrow();
    expect(() => buatBerkasKTM({ idBerkas: '' })).toThrow();
    expect(() => buatBerkasKTM({ formatFile: '' })).toThrow();
    expect(() => buatBerkasKTM({ lokasiPenyimpanan: '' })).toThrow();
  });
});
