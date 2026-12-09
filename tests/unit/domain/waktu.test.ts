import { describe, expect, it } from 'vitest';
import {
  apakahBeririsan,
  menitKeJam,
  parseJamKeMenit,
  tanggalWIB,
  validasiFormatJam,
  validasiFormatTanggal,
} from '../../../src/domain/waktu';

describe('Domain: waktu.ts', () => {
  it('W-01: parseJamKeMenit mengonversi format HH:mm ke menit dengan benar', () => {
    expect(parseJamKeMenit('07:00')).toBe(420);
    expect(parseJamKeMenit('21:00')).toBe(1260);
    expect(parseJamKeMenit('00:00')).toBe(0);
    expect(parseJamKeMenit('23:59')).toBe(1439);
    expect(menitKeJam(420)).toBe('07:00');
    expect(menitKeJam(1260)).toBe('21:00');
  });

  it('W-02: menolak format jam dan tanggal yang tidak valid', () => {
    expect(validasiFormatJam('7:0')).toBe(false);
    expect(validasiFormatJam('25:00')).toBe(false);
    expect(validasiFormatJam('12:60')).toBe(false);
    expect(() => parseJamKeMenit('7:0')).toThrow();
    expect(() => parseJamKeMenit('25:00')).toThrow();
    expect(() => parseJamKeMenit('12:60')).toThrow();

    expect(validasiFormatTanggal('2026-13-01')).toBe(false);
    expect(validasiFormatTanggal('2026-02-30')).toBe(false);
    expect(validasiFormatTanggal('2026-12-15')).toBe(true);
    expect(validasiFormatTanggal('15-12-2026')).toBe(false);
  });

  it('mengonversi Date ke tanggal WIB (Asia/Jakarta)', () => {
    // 2026-12-09 18:00 UTC = 2026-12-10 01:00 WIB
    const date = new Date('2026-12-09T18:00:00Z');
    expect(tanggalWIB(date)).toBe('2026-12-10');
  });

  it('apakahBeririsan mengikuti aturan interval setengah terbuka [a, b)', () => {
    expect(apakahBeririsan('09:00', '11:00', '10:00', '12:00')).toBe(true);
    expect(apakahBeririsan('09:00', '10:00', '10:00', '11:00')).toBe(false);
  });
});
