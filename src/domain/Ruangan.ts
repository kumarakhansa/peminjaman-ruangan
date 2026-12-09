import { ValidasiDomainError } from '../errors';

export interface DataRuangan {
  readonly idRuangan: string;
  readonly namaRuangan: string;
  readonly kapasitas: number;
  readonly fasilitas: string;
}

export class Ruangan {
  readonly idRuangan: string;
  readonly namaRuangan: string;
  readonly kapasitas: number;
  readonly fasilitas: string;

  constructor(data: DataRuangan) {
    if (data.idRuangan.trim().length === 0) {
      throw new ValidasiDomainError('idRuangan tidak boleh kosong.');
    }
    if (data.namaRuangan.trim().length === 0) {
      throw new ValidasiDomainError('namaRuangan tidak boleh kosong.');
    }
    if (!Number.isInteger(data.kapasitas) || data.kapasitas <= 0) {
      throw new ValidasiDomainError('kapasitas ruangan harus bilangan bulat lebih dari 0.');
    }

    this.idRuangan = data.idRuangan;
    this.namaRuangan = data.namaRuangan;
    this.kapasitas = data.kapasitas;
    this.fasilitas = data.fasilitas;
  }
}
