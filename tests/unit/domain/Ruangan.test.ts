import { describe, expect, it } from 'vitest';
import { buatRuangan } from '../../helpers/builders';

describe('Domain: Ruangan', () => {
  it('R-01: Ruangan valid dapat dibuat', () => {
    const ruangan = buatRuangan({
      idRuangan: 'R-01',
      namaRuangan: 'Auditorium',
      kapasitas: 100,
      fasilitas: 'Sound System',
    });

    expect(ruangan.idRuangan).toBe('R-01');
    expect(ruangan.namaRuangan).toBe('Auditorium');
    expect(ruangan.kapasitas).toBe(100);
    expect(ruangan.fasilitas).toBe('Sound System');
  });

  it('R-02: kapasitas <= 0 atau non-integer ditolak', () => {
    expect(() => buatRuangan({ kapasitas: 0 })).toThrow();
    expect(() => buatRuangan({ kapasitas: -5 })).toThrow();
    expect(() => buatRuangan({ kapasitas: 10.5 })).toThrow();
  });

  it('R-03: namaRuangan atau idRuangan kosong ditolak', () => {
    expect(() => buatRuangan({ idRuangan: '' })).toThrow();
    expect(() => buatRuangan({ idRuangan: '   ' })).toThrow();
    expect(() => buatRuangan({ namaRuangan: '' })).toThrow();
    expect(() => buatRuangan({ namaRuangan: '   ' })).toThrow();
  });
});
