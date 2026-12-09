export interface DataMahasiswa {
  readonly nim: string;
  readonly nama: string;
  readonly email: string;
}

export class Mahasiswa {
  readonly nim: string;
  readonly nama: string;
  readonly email: string;

  constructor(data: DataMahasiswa) {
    this.nim = data.nim;
    this.nama = data.nama;
    this.email = data.email;
  }
}
