import { BATAS_UKURAN_BYTE } from '../config';
import { BerkasUnggahan } from '../domain/types';

const REGEX_NIM = /^[0-9]{15}$/;
const EKSTENSI_KTM = ['jpg', 'jpeg'] as const;
const EKSTENSI_SURAT = ['pdf'] as const;

export function ekstrakEkstensi(namaFile: string): string | null {
  const indeksTitik = namaFile.lastIndexOf('.');
  if (indeksTitik <= 0 || indeksTitik === namaFile.length - 1) {
    return null;
  }
  return namaFile.slice(indeksTitik + 1).toLowerCase();
}

export class ValidasiService {
  validasiNIM(nim: string | null | undefined): boolean {
    if (typeof nim !== 'string') {
      return false;
    }
    return REGEX_NIM.test(nim);
  }

  validasiBerkasKTM(berkas: BerkasUnggahan | null): boolean {
    return this.validasiBerkas(berkas, EKSTENSI_KTM, 'image/jpeg');
  }

  validasiBerkasSuratPengantar(berkas: BerkasUnggahan | null): boolean {
    return this.validasiBerkas(berkas, EKSTENSI_SURAT, 'application/pdf');
  }

  private validasiBerkas(
    berkas: BerkasUnggahan | null,
    ekstensiDiizinkan: readonly string[],
    mimeDiizinkan: string,
  ): boolean {
    if (!berkas) {
      return false;
    }
    if (
      !Number.isInteger(berkas.ukuranByte) ||
      berkas.ukuranByte <= 0 ||
      berkas.ukuranByte > BATAS_UKURAN_BYTE
    ) {
      return false;
    }
    const ekstensi = ekstrakEkstensi(berkas.namaFile);
    if (!ekstensi || !ekstensiDiizinkan.includes(ekstensi)) {
      return false;
    }
    return berkas.mimeType.toLowerCase() === mimeDiizinkan;
  }
}
