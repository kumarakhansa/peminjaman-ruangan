export interface KonfigurasiJamOperasional {
  readonly mulai: string;
  readonly selesai: string;
}

export const JAM_OPERASIONAL: KonfigurasiJamOperasional = {
  mulai: '07:00',
  selesai: '21:00',
};

export const BATAS_UKURAN_BYTE = 2 * 1024 * 1024; // 2.097.152 byte (2 MB)

export const MAKS_PERCOBAAN_NOMOR_TIKET = 10;

export const ZONA_WAKTU_ACUAN = 'Asia/Jakarta';

export type KodeGagal =
  | 'NIM_TIDAK_VALID'
  | 'SLOT_TIDAK_TERSEDIA'
  | 'KTM_TIDAK_VALID'
  | 'SURAT_PENGANTAR_TIDAK_VALID'
  | 'INPUT_TIDAK_VALID'
  | 'SESI_SSO_TIDAK_VALID'
  | 'KESALAHAN_SISTEM';

export interface DefinisiPesanGagal {
  readonly pesan: string;
  readonly kembaliKeLangkah: number | null;
}

export const PESAN_GAGAL: Record<KodeGagal, DefinisiPesanGagal> = {
  NIM_TIDAK_VALID: {
    pesan: 'Layanan ini hanya berlaku bagi mahasiswa aktif.',
    kembaliKeLangkah: null,
  },
  SLOT_TIDAK_TERSEDIA: {
    pesan: 'Slot jadwal sudah terisi. Silakan pilih waktu atau ruangan lain.',
    kembaliKeLangkah: 4,
  },
  KTM_TIDAK_VALID: {
    pesan: 'Berkas KTM harus berformat JPG atau JPEG dengan ukuran maksimal 2 MB.',
    kembaliKeLangkah: 7,
  },
  SURAT_PENGANTAR_TIDAK_VALID: {
    pesan: 'Berkas surat pengantar harus berformat PDF dengan ukuran maksimal 2 MB.',
    kembaliKeLangkah: 7,
  },
  INPUT_TIDAK_VALID: {
    pesan: 'Data pengajuan tidak valid.',
    kembaliKeLangkah: 7,
  },
  SESI_SSO_TIDAK_VALID: {
    pesan: 'Sesi login tidak valid. Silakan masuk kembali.',
    kembaliKeLangkah: null,
  },
  KESALAHAN_SISTEM: {
    pesan: 'Terjadi kesalahan sistem. Silakan coba lagi.',
    kembaliKeLangkah: null,
  },
};
