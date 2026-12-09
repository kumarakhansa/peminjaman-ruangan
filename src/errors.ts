export class SlotTidakTersediaError extends Error {
  constructor(pesan = 'Slot jadwal tidak tersedia.') {
    super(pesan);
    this.name = 'SlotTidakTersediaError';
  }
}

export class RuanganTidakDitemukanError extends Error {
  constructor(idRuangan: string) {
    super(`Ruangan dengan id "${idRuangan}" tidak ditemukan.`);
    this.name = 'RuanganTidakDitemukanError';
  }
}

export class SesiSsoTidakValidError extends Error {
  constructor(pesan = 'Sesi SSO tidak valid.') {
    super(pesan);
    this.name = 'SesiSsoTidakValidError';
  }
}

export class ValidasiDomainError extends Error {
  constructor(pesan: string) {
    super(pesan);
    this.name = 'ValidasiDomainError';
  }
}

export class GagalGenerateNomorTiketError extends Error {
  constructor(maksPercobaan: number) {
    super(`Gagal menghasilkan nomor tiket unik setelah ${maksPercobaan} percobaan.`);
    this.name = 'GagalGenerateNomorTiketError';
  }
}

export class NomorTiketSudahAdaError extends Error {
  constructor(nomorTiket: string) {
    super(`Nomor tiket "${nomorTiket}" sudah ada.`);
    this.name = 'NomorTiketSudahAdaError';
  }
}
