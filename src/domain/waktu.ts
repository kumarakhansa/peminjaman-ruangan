import { ZONA_WAKTU_ACUAN } from '../config';
import { ValidasiDomainError } from '../errors';

export type TanggalISO = string; // 'YYYY-MM-DD'
export type JamHHmm = string; // 'HH:mm'

const REGEX_JAM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const REGEX_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

export function validasiFormatJam(jam: string): boolean {
  return REGEX_JAM.test(jam);
}

export function parseJamKeMenit(jam: string): number {
  const cocok = REGEX_JAM.exec(jam);
  if (!cocok) {
    throw new ValidasiDomainError(`Format jam tidak valid: "${jam}". Gunakan format HH:mm.`);
  }
  const jamAngka = Number(cocok[1]);
  const menitAngka = Number(cocok[2]);
  return jamAngka * 60 + menitAngka;
}

export function menitKeJam(totalMenit: number): JamHHmm {
  if (!Number.isInteger(totalMenit) || totalMenit < 0 || totalMenit >= 24 * 60) {
    throw new ValidasiDomainError(`Total menit di luar rentang 0..1439: ${totalMenit}`);
  }
  const jam = String(Math.floor(totalMenit / 60)).padStart(2, '0');
  const menit = String(totalMenit % 60).padStart(2, '0');
  return `${jam}:${menit}`;
}

export function validasiFormatTanggal(tanggal: string): boolean {
  const cocok = REGEX_TANGGAL.exec(tanggal);
  if (!cocok) {
    return false;
  }
  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) {
    return false;
  }
  const tgl = new Date(Date.UTC(tahun, bulan - 1, hari));
  return (
    tgl.getUTCFullYear() === tahun &&
    tgl.getUTCMonth() === bulan - 1 &&
    tgl.getUTCDate() === hari
  );
}

export function tanggalWIB(date: Date): TanggalISO {
  const bagian = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA_WAKTU_ACUAN,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const tahun = bagian.find((p) => p.type === 'year')?.value;
  const bulan = bagian.find((p) => p.type === 'month')?.value;
  const hari = bagian.find((p) => p.type === 'day')?.value;

  if (!tahun || !bulan || !hari) {
    throw new ValidasiDomainError('Gagal memformat tanggal ke zona waktu WIB.');
  }
  return `${tahun}-${bulan}-${hari}`;
}

export function apakahBeririsan(
  mulaiA: JamHHmm,
  selesaiA: JamHHmm,
  mulaiB: JamHHmm,
  selesaiB: JamHHmm,
): boolean {
  const a = parseJamKeMenit(mulaiA);
  const b = parseJamKeMenit(selesaiA);
  const c = parseJamKeMenit(mulaiB);
  const d = parseJamKeMenit(selesaiB);
  return a < d && c < b;
}
