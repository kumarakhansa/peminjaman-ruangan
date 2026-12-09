import { ValidasiDomainError } from '../errors';
import { JenisBerkas } from './enums';

export interface DataBerkasPendukung {
  readonly idBerkas: string;
  readonly jenis: JenisBerkas;
  readonly namaFile: string;
  readonly formatFile: string;
  readonly ukuranByte: number;
  readonly lokasiPenyimpanan: string;
}

export class BerkasPendukung {
  readonly idBerkas: string;
  readonly jenis: JenisBerkas;
  readonly namaFile: string;
  readonly formatFile: string;
  readonly ukuranByte: number;
  readonly lokasiPenyimpanan: string;

  constructor(data: DataBerkasPendukung) {
    if (data.idBerkas.trim().length === 0) {
      throw new ValidasiDomainError('idBerkas tidak boleh kosong.');
    }
    if (data.namaFile.trim().length === 0) {
      throw new ValidasiDomainError('namaFile tidak boleh kosong.');
    }
    if (data.formatFile.trim().length === 0) {
      throw new ValidasiDomainError('formatFile tidak boleh kosong.');
    }
    if (data.lokasiPenyimpanan.trim().length === 0) {
      throw new ValidasiDomainError('lokasiPenyimpanan tidak boleh kosong.');
    }
    if (!Number.isInteger(data.ukuranByte) || data.ukuranByte < 0) {
      throw new ValidasiDomainError('ukuranByte harus bilangan bulat >= 0.');
    }

    this.idBerkas = data.idBerkas;
    this.jenis = data.jenis;
    this.namaFile = data.namaFile;
    this.formatFile = data.formatFile;
    this.ukuranByte = data.ukuranByte;
    this.lokasiPenyimpanan = data.lokasiPenyimpanan;
  }
}
