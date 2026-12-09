import { JAM_OPERASIONAL, KodeGagal, PESAN_GAGAL } from '../config';
import { BerkasPendukung } from '../domain/BerkasPendukung';
import { JenisBerkas, StatusSlot } from '../domain/enums';
import { Mahasiswa } from '../domain/Mahasiswa';
import { Ruangan } from '../domain/Ruangan';
import { SlotJadwal } from '../domain/SlotJadwal';
import { TiketPengajuan } from '../domain/TiketPengajuan';
import { BerkasUnggahan, DataPengajuan } from '../domain/types';
import {
  parseJamKeMenit,
  TanggalISO,
  tanggalWIB,
  validasiFormatJam,
  validasiFormatTanggal,
} from '../domain/waktu';
import {
  RuanganTidakDitemukanError,
  SesiSsoTidakValidError,
  SlotTidakTersediaError,
} from '../errors';
import { Clock } from '../ports/Clock';
import { IdGenerator } from '../ports/IdGenerator';
import { PenyimpananBerkas } from '../ports/PenyimpananBerkas';
import { RuanganRepository } from '../ports/RuanganRepository';
import { SSOService } from '../ports/SSOService';
import { JadwalService } from '../services/JadwalService';
import { TiketService } from '../services/TiketService';
import { ekstrakEkstensi, ValidasiService } from '../services/ValidasiService';

export type HasilPengajuan =
  | { readonly berhasil: true; readonly tiket: TiketPengajuan }
  | {
      readonly berhasil: false;
      readonly kode: KodeGagal;
      readonly pesan: string;
      readonly kembaliKeLangkah: number | null;
      readonly detail?: string;
    };

export class PengajuanController {
  constructor(
    private readonly ssoService: SSOService,
    private readonly ruanganRepo: RuanganRepository,
    private readonly jadwalService: JadwalService,
    private readonly validasiService: ValidasiService,
    private readonly tiketService: TiketService,
    private readonly penyimpananBerkas: PenyimpananBerkas,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async ambilDaftarRuangan(): Promise<Ruangan[]> {
    return this.ruanganRepo.semua();
  }

  async ambilJadwal(idRuangan: string, tanggal: TanggalISO): Promise<SlotJadwal[]> {
    const ruangan = await this.ruanganRepo.cariById(idRuangan);
    if (!ruangan) {
      throw new RuanganTidakDitemukanError(idRuangan);
    }
    return this.jadwalService.ambilSlot(idRuangan, tanggal);
  }

  async siapkanFormulir(sessionSSO: string): Promise<Mahasiswa> {
    return this.ssoService.ambilProfil(sessionSSO);
  }

  async kirimPengajuan(data: DataPengajuan): Promise<HasilPengajuan> {
    // 1. Ambil profil via SSO
    let mahasiswa: Mahasiswa;
    try {
      mahasiswa = await this.ssoService.ambilProfil(data.sessionSSO);
    } catch (error) {
      if (error instanceof SesiSsoTidakValidError) {
        return this.gagal('SESI_SSO_TIDAK_VALID');
      }
      return this.gagal('KESALAHAN_SISTEM');
    }

    // 2. Validasi NIM (langkah 8 / 8a)
    if (!this.validasiService.validasiNIM(mahasiswa.nim)) {
      return this.gagal('NIM_TIDAK_VALID');
    }

    // 3. Validasi input dasar (BR-08, BR-09, BR-10, ruangan ada, format tanggal/jam)
    const detailInputTidakValid = await this.validasiInputDasar(data);
    if (detailInputTidakValid !== null) {
      return this.gagal('INPUT_TIDAK_VALID', detailInputTidakValid);
    }

    // 4. Cek ulang ketersediaan slot (langkah 9 / 9a)
    const tersedia = await this.jadwalService.cekKetersediaan(
      data.idRuangan,
      data.tanggal,
      data.jamMulai,
      data.jamSelesai,
    );
    if (!tersedia) {
      return this.gagal('SLOT_TIDAK_TERSEDIA');
    }

    // 5. Validasi format & ukuran berkas (langkah 10 / 10a sebelum 10b)
    if (!this.validasiService.validasiBerkasKTM(data.berkasKTM)) {
      return this.gagal('KTM_TIDAK_VALID');
    }
    if (!this.validasiService.validasiBerkasSuratPengantar(data.berkasSuratPengantar)) {
      return this.gagal('SURAT_PENGANTAR_TIDAK_VALID');
    }

    const unggahanKTM = data.berkasKTM!;
    const unggahanSurat = data.berkasSuratPengantar!;

    // 6. Efek samping berurutan + kompensasi (langkah 11)
    const lokasiTersimpan: string[] = [];
    let nomorTiketTersimpan: string | null = null;

    try {
      const nomorTiket = await this.tiketService.generateNomorTiket();

      const lokasiKTM = await this.penyimpananBerkas.simpan(unggahanKTM, JenisBerkas.KTM);
      lokasiTersimpan.push(lokasiKTM);

      const lokasiSurat = await this.penyimpananBerkas.simpan(
        unggahanSurat,
        JenisBerkas.SURAT_PENGANTAR,
      );
      lokasiTersimpan.push(lokasiSurat);

      const berkasKTM = this.buatEntitasBerkas(unggahanKTM, JenisBerkas.KTM, lokasiKTM);
      const berkasSurat = this.buatEntitasBerkas(
        unggahanSurat,
        JenisBerkas.SURAT_PENGANTAR,
        lokasiSurat,
      );

      const slotKandidat = new SlotJadwal({
        idSlot: this.idGenerator.baru('SLOT'),
        idRuangan: data.idRuangan,
        tanggal: data.tanggal,
        jamMulai: data.jamMulai,
        jamSelesai: data.jamSelesai,
        status: StatusSlot.KOSONG,
      });

      const tiket = await this.tiketService.buatTiket({
        nomorTiket,
        nim: mahasiswa.nim,
        idSlot: slotKandidat.idSlot,
        namaKegiatan: data.namaKegiatan.trim(),
        berkas: [berkasKTM, berkasSurat],
      });
      nomorTiketTersimpan = tiket.nomorTiket;

      await this.jadwalService.kunciSlot(slotKandidat);

      return { berhasil: true, tiket };
    } catch (error) {
      await this.kompensasi(nomorTiketTersimpan, lokasiTersimpan);

      if (error instanceof SlotTidakTersediaError) {
        return this.gagal('SLOT_TIDAK_TERSEDIA');
      }
      return this.gagal('KESALAHAN_SISTEM');
    }
  }

  private async validasiInputDasar(data: DataPengajuan): Promise<string | null> {
    if (data.namaKegiatan.trim().length === 0) {
      return 'Nama kegiatan wajib diisi.';
    }
    if (!validasiFormatTanggal(data.tanggal)) {
      return 'Format tanggal tidak valid.';
    }
    const hariIni = tanggalWIB(this.clock.sekarang());
    if (data.tanggal < hariIni) {
      return 'Tanggal pengajuan tidak boleh di masa lampau.';
    }
    if (!validasiFormatJam(data.jamMulai) || !validasiFormatJam(data.jamSelesai)) {
      return 'Format jam tidak valid.';
    }
    const mulaiMenit = parseJamKeMenit(data.jamMulai);
    const selesaiMenit = parseJamKeMenit(data.jamSelesai);
    if (mulaiMenit >= selesaiMenit) {
      return 'Jam mulai harus lebih awal daripada jam selesai.';
    }
    const batasMulai = parseJamKeMenit(JAM_OPERASIONAL.mulai);
    const batasSelesai = parseJamKeMenit(JAM_OPERASIONAL.selesai);
    if (mulaiMenit < batasMulai || selesaiMenit > batasSelesai) {
      return 'Waktu pengajuan berada di luar jam operasional.';
    }
    const ruangan = await this.ruanganRepo.cariById(data.idRuangan);
    if (!ruangan) {
      return 'Ruangan tidak ditemukan.';
    }
    return null;
  }

  private buatEntitasBerkas(
    unggahan: BerkasUnggahan,
    jenis: JenisBerkas,
    lokasiPenyimpanan: string,
  ): BerkasPendukung {
    const formatFile = ekstrakEkstensi(unggahan.namaFile) ?? '';
    return new BerkasPendukung({
      idBerkas: this.idGenerator.baru('BRK'),
      jenis,
      namaFile: unggahan.namaFile,
      formatFile,
      ukuranByte: unggahan.ukuranByte,
      lokasiPenyimpanan,
    });
  }

  private async kompensasi(
    nomorTiket: string | null,
    lokasiTersimpan: string[],
  ): Promise<void> {
    if (nomorTiket !== null) {
      await this.tiketService.hapusTiket(nomorTiket).catch(() => undefined);
    }
    for (const lokasi of lokasiTersimpan) {
      await this.penyimpananBerkas.hapus(lokasi).catch(() => undefined);
    }
  }

  private gagal(kode: KodeGagal, detail?: string): HasilPengajuan {
    const definisi = PESAN_GAGAL[kode];
    if (detail !== undefined) {
      return {
        berhasil: false,
        kode,
        pesan: definisi.pesan,
        kembaliKeLangkah: definisi.kembaliKeLangkah,
        detail,
      };
    }
    return {
      berhasil: false,
      kode,
      pesan: definisi.pesan,
      kembaliKeLangkah: definisi.kembaliKeLangkah,
    };
  }
}
