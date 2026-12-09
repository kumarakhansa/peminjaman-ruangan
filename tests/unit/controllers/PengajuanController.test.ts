import { describe, expect, it, vi } from 'vitest';
import { BATAS_UKURAN_BYTE, PESAN_GAGAL } from '../../../src/config';
import { PengajuanController } from '../../../src/controllers/PengajuanController';
import { JenisBerkas, StatusSlot, StatusTiket } from '../../../src/domain/enums';
import { Ruangan } from '../../../src/domain/Ruangan';
import { SlotJadwal } from '../../../src/domain/SlotJadwal';
import { DataPengajuan } from '../../../src/domain/types';
import {
  RuanganTidakDitemukanError,
  SesiSsoTidakValidError,
  SlotTidakTersediaError,
} from '../../../src/errors';
import { FakeSSOService } from '../../../src/infrastructure/in-memory/FakeSSOService';
import { FixedClock } from '../../../src/infrastructure/in-memory/FixedClock';
import { InMemoryPenyimpananBerkas } from '../../../src/infrastructure/in-memory/InMemoryPenyimpananBerkas';
import { InMemoryRuanganRepository } from '../../../src/infrastructure/in-memory/InMemoryRuanganRepository';
import { InMemorySlotJadwalRepository } from '../../../src/infrastructure/in-memory/InMemorySlotJadwalRepository';
import { InMemoryTiketRepository } from '../../../src/infrastructure/in-memory/InMemoryTiketRepository';
import { SequentialIdGenerator } from '../../../src/infrastructure/in-memory/SequentialIdGenerator';
import { JadwalService } from '../../../src/services/JadwalService';
import { TiketService } from '../../../src/services/TiketService';
import { ValidasiService } from '../../../src/services/ValidasiService';
import {
  buatMahasiswa,
  buatRuangan,
  buatSlotJadwal,
  buatUnggahanKTM,
  buatUnggahanSurat,
  FIXTURE_ID_RUANGAN,
  FIXTURE_NIM_VALID,
  FIXTURE_TANGGAL,
  FIXTURE_WAKTU_SEKARANG,
} from '../../helpers/builders';
import { FakeRandomSource } from '../../helpers/fakes';

describe('Controller: PengajuanController', () => {
  const setup = (opsi?: {
    ruangan?: Ruangan[];
    slotAwal?: SlotJadwal[];
    urutanRandom?: number[];
  }) => {
    const ssoService = new FakeSSOService();
    ssoService.daftarkanSesi('SESI-VALID', buatMahasiswa());

    const ruanganRepo = new InMemoryRuanganRepository(opsi?.ruangan ?? [buatRuangan()]);
    const slotRepo = new InMemorySlotJadwalRepository(opsi?.slotAwal ?? []);
    const tiketRepo = new InMemoryTiketRepository();
    const penyimpananBerkas = new InMemoryPenyimpananBerkas();
    const clock = new FixedClock(FIXTURE_WAKTU_SEKARANG);
    const idGenerator = new SequentialIdGenerator();
    const randomSource = new FakeRandomSource(opsi?.urutanRandom ?? [123456, 654321]);

    const jadwalService = new JadwalService(slotRepo, idGenerator);
    const validasiService = new ValidasiService();
    const tiketService = new TiketService(tiketRepo, randomSource, clock);

    const controller = new PengajuanController(
      ssoService,
      ruanganRepo,
      jadwalService,
      validasiService,
      tiketService,
      penyimpananBerkas,
      clock,
      idGenerator,
    );

    return {
      controller,
      ssoService,
      ruanganRepo,
      slotRepo,
      tiketRepo,
      penyimpananBerkas,
      clock,
      jadwalService,
      validasiService,
      tiketService,
    };
  };

  const buatDataValid = (override: Partial<DataPengajuan> = {}): DataPengajuan => ({
    sessionSSO: 'SESI-VALID',
    idRuangan: FIXTURE_ID_RUANGAN,
    tanggal: FIXTURE_TANGGAL,
    jamMulai: '09:00',
    jamSelesai: '11:00',
    namaKegiatan: 'Rapat Kerja Himpunan',
    berkasKTM: buatUnggahanKTM(),
    berkasSuratPengantar: buatUnggahanSurat(),
    ...override,
  });

  describe('Alur baca (langkah 1-6)', () => {
    it('P-01: ambilDaftarRuangan mengembalikan ruangan beserta kapasitas dan fasilitas', async () => {
      const { controller } = setup();
      const daftar = await controller.ambilDaftarRuangan();

      expect(daftar).toHaveLength(1);
      expect(daftar[0]?.idRuangan).toBe(FIXTURE_ID_RUANGAN);
      expect(daftar[0]?.kapasitas).toBe(40);
      expect(daftar[0]?.fasilitas).toBe('Proyektor, AC, Papan Tulis');
    });

    it('P-02: ambilDaftarRuangan mengembalikan array kosong bila belum ada ruangan', async () => {
      const { controller } = setup({ ruangan: [] });
      expect(await controller.ambilDaftarRuangan()).toEqual([]);
    });

    it('P-03: ambilJadwal mengembalikan slot Kosong/Dikunci/Terpakai sesuai kondisi', async () => {
      const { controller } = setup({
        slotAwal: [
          buatSlotJadwal({ idSlot: 'S1', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
          buatSlotJadwal({ idSlot: 'S2', jamMulai: '13:00', jamSelesai: '15:00', status: StatusSlot.TERPAKAI }),
        ],
      });

      const jadwal = await controller.ambilJadwal(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(jadwal.map((s) => s.status)).toEqual([
        StatusSlot.KOSONG,
        StatusSlot.DIKUNCI,
        StatusSlot.KOSONG,
        StatusSlot.TERPAKAI,
        StatusSlot.KOSONG,
      ]);
    });

    it('P-04: ambilJadwal untuk ruangan tidak dikenal melempar RuanganTidakDitemukanError', async () => {
      const { controller } = setup();
      await expect(controller.ambilJadwal('R-999', FIXTURE_TANGGAL)).rejects.toThrow(
        RuanganTidakDitemukanError,
      );
    });

    it('P-05: siapkanFormulir mengembalikan nama dan nim dari SSO', async () => {
      const { controller } = setup();
      const profil = await controller.siapkanFormulir('SESI-VALID');
      expect(profil.nama).toBe('Budi Santoso');
      expect(profil.nim).toBe(FIXTURE_NIM_VALID);
    });

    it('P-06: siapkanFormulir dengan sesi tidak valid melempar SesiSsoTidakValidError', async () => {
      const { controller } = setup();
      await expect(controller.siapkanFormulir('SESI-PALSU')).rejects.toThrow(
        SesiSsoTidakValidError,
      );
    });
  });

  describe('Aliran utama (kirimPengajuan, langkah 7-12)', () => {
    it('P-10: happy path menghasilkan berhasil=true, tiket DIAJUKAN, nomor 6 digit, 2 berkas tersimpan, dan nim dari SSO', async () => {
      const { controller, penyimpananBerkas, slotRepo } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid());

      expect(hasil.berhasil).toBe(true);
      if (!hasil.berhasil) return;

      expect(hasil.tiket.status).toBe(StatusTiket.DIAJUKAN);
      expect(hasil.tiket.nomorTiket).toBe('123456');
      expect(hasil.tiket.nim).toBe(FIXTURE_NIM_VALID);
      expect(hasil.tiket.berkas).toHaveLength(2);
      expect(hasil.tiket.berkas.map((b) => b.jenis)).toEqual([
        JenisBerkas.KTM,
        JenisBerkas.SURAT_PENGANTAR,
      ]);
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(2);
      const slotTiket = slotRepo.semuaPersisten().find((slot) => slot.idSlot === hasil.tiket.idSlot);
      expect(slotTiket?.status).toBe(StatusSlot.DIKUNCI);
    });

    it('P-11: setelah sukses, ambilJadwal menampilkan interval berstatus DIKUNCI dan tiket ditemukan via cariByNomor', async () => {
      const { controller, tiketRepo } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid());
      expect(hasil.berhasil).toBe(true);
      if (!hasil.berhasil) return;

      const jadwal = await controller.ambilJadwal(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      const slotTerkunci = jadwal.find((s) => s.jamMulai === '09:00' && s.jamSelesai === '11:00');
      expect(slotTerkunci?.status).toBe(StatusSlot.DIKUNCI);

      const tersimpan = await tiketRepo.cariByNomor(hasil.tiket.nomorTiket);
      expect(tersimpan).toBe(hasil.tiket);
    });

    it('P-12: urutan efek samping sesuai spesifikasi 8.2', async () => {
      const ctx = setup();
      const urutanPanggilan: string[] = [];

      const ssoSpy = vi.spyOn(ctx.ssoService, 'ambilProfil').mockImplementation(async (s) => {
        urutanPanggilan.push('SSO');
        return FakeSSOService.prototype.ambilProfil.call(ctx.ssoService, s);
      });
      const nimSpy = vi.spyOn(ctx.validasiService, 'validasiNIM').mockImplementation((nim) => {
        urutanPanggilan.push('NIM');
        return ValidasiService.prototype.validasiNIM.call(ctx.validasiService, nim);
      });
      const cekSpy = vi
        .spyOn(ctx.jadwalService, 'cekKetersediaan')
        .mockImplementation(async (r, t, m, s) => {
          urutanPanggilan.push('cekKetersediaan');
          return JadwalService.prototype.cekKetersediaan.call(ctx.jadwalService, r, t, m, s);
        });
      const ktmSpy = vi.spyOn(ctx.validasiService, 'validasiBerkasKTM').mockImplementation((b) => {
        urutanPanggilan.push('validasiKTM');
        return ValidasiService.prototype.validasiBerkasKTM.call(ctx.validasiService, b);
      });
      const suratSpy = vi
        .spyOn(ctx.validasiService, 'validasiBerkasSuratPengantar')
        .mockImplementation((b) => {
          urutanPanggilan.push('validasiSurat');
          return ValidasiService.prototype.validasiBerkasSuratPengantar.call(ctx.validasiService, b);
        });
      const nomorSpy = vi.spyOn(ctx.tiketService, 'generateNomorTiket').mockImplementation(async () => {
        urutanPanggilan.push('generateNomor');
        return TiketService.prototype.generateNomorTiket.call(ctx.tiketService);
      });
      const berkasSpy = vi
        .spyOn(ctx.penyimpananBerkas, 'simpan')
        .mockImplementation(async (b, j) => {
          urutanPanggilan.push(`simpanBerkas:${j}`);
          return InMemoryPenyimpananBerkas.prototype.simpan.call(ctx.penyimpananBerkas, b, j);
        });
      const tiketSpy = vi.spyOn(ctx.tiketService, 'buatTiket').mockImplementation(async (d) => {
        urutanPanggilan.push('buatTiket');
        return TiketService.prototype.buatTiket.call(ctx.tiketService, d);
      });
      const kunciSpy = vi.spyOn(ctx.jadwalService, 'kunciSlot').mockImplementation(async (s) => {
        urutanPanggilan.push('kunciSlot');
        return JadwalService.prototype.kunciSlot.call(ctx.jadwalService, s);
      });

      await ctx.controller.kirimPengajuan(buatDataValid());

      expect(urutanPanggilan).toEqual([
        'SSO',
        'NIM',
        'cekKetersediaan',
        'validasiKTM',
        'validasiSurat',
        'generateNomor',
        'simpanBerkas:KTM',
        'simpanBerkas:SURAT_PENGANTAR',
        'buatTiket',
        'kunciSlot',
      ]);

      ssoSpy.mockRestore();
      nimSpy.mockRestore();
      cekSpy.mockRestore();
      ktmSpy.mockRestore();
      suratSpy.mockRestore();
      nomorSpy.mockRestore();
      berkasSpy.mockRestore();
      tiketSpy.mockRestore();
      kunciSpy.mockRestore();
    });

    it('P-13: dua pengajuan sukses pada slot berbeda menghasilkan nomor tiket berbeda', async () => {
      const { controller } = setup({ urutanRandom: [111111, 222222] });

      const hasil1 = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '09:00', jamSelesai: '11:00' }),
      );
      const hasil2 = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '13:00', jamSelesai: '15:00' }),
      );

      expect(hasil1.berhasil).toBe(true);
      expect(hasil2.berhasil).toBe(true);
      if (hasil1.berhasil && hasil2.berhasil) {
        expect(hasil1.tiket.nomorTiket).not.toBe(hasil2.tiket.nomorTiket);
      }
    });
  });

  describe('Alur alternatif', () => {
    it('P-20: 8a NIM 14 digit mengembalikan NIM_TIDAK_VALID tanpa efek samping dan tanpa cekKetersediaan', async () => {
      const { controller, ssoService, jadwalService, penyimpananBerkas, tiketRepo, slotRepo } =
        setup();
      ssoService.daftarkanSesi('SESI-14', buatMahasiswa({ nim: '23515020011100' }));
      const cekSpy = vi.spyOn(jadwalService, 'cekKetersediaan');

      const hasil = await controller.kirimPengajuan(buatDataValid({ sessionSSO: 'SESI-14' }));

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'NIM_TIDAK_VALID',
        pesan: PESAN_GAGAL.NIM_TIDAK_VALID.pesan,
        kembaliKeLangkah: null,
      });
      expect(cekSpy).not.toHaveBeenCalled();
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });

    it('P-21: 8a NIM mengandung huruf mengembalikan NIM_TIDAK_VALID', async () => {
      const { controller, ssoService } = setup();
      ssoService.daftarkanSesi('SESI-HURUF', buatMahasiswa({ nim: '23515020011100A' }));

      const hasil = await controller.kirimPengajuan(buatDataValid({ sessionSSO: 'SESI-HURUF' }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) {
        expect(hasil.kode).toBe('NIM_TIDAK_VALID');
      }
    });

    it('P-30: 9a slot sudah DIKUNCI mengembalikan SLOT_TIDAK_TERSEDIA (kembaliKeLangkah=4) tanpa efek samping', async () => {
      const { controller, penyimpananBerkas, tiketRepo } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI })],
      });

      const hasil = await controller.kirimPengajuan(buatDataValid());
      expect(hasil).toEqual({
        berhasil: false,
        kode: 'SLOT_TIDAK_TERSEDIA',
        pesan: PESAN_GAGAL.SLOT_TIDAK_TERSEDIA.pesan,
        kembaliKeLangkah: 4,
      });
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
    });

    it('P-31: 9a slot sudah TERPAKAI mengembalikan SLOT_TIDAK_TERSEDIA', async () => {
      const { controller } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.TERPAKAI })],
      });

      const hasil = await controller.kirimPengajuan(buatDataValid());
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) {
        expect(hasil.kode).toBe('SLOT_TIDAK_TERSEDIA');
      }
    });

    it('P-32: 9a irisan sebagian dengan slot terisi mengembalikan SLOT_TIDAK_TERSEDIA', async () => {
      const { controller } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '10:00', jamSelesai: '12:00', status: StatusSlot.DIKUNCI })],
      });

      const hasil = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '09:00', jamSelesai: '11:00' }),
      );
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) {
        expect(hasil.kode).toBe('SLOT_TIDAK_TERSEDIA');
      }
    });

    it('P-33: balapan dua kirimPengajuan konkuren menghasilkan tepat 1 berhasil dan 1 SLOT_TIDAK_TERSEDIA tanpa data yatim', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup({
        urutanRandom: [111111, 222222],
      });

      const [hasil1, hasil2] = await Promise.all([
        controller.kirimPengajuan(buatDataValid()),
        controller.kirimPengajuan(buatDataValid()),
      ]);

      const daftarHasil = [hasil1, hasil2];
      const sukses = daftarHasil.filter((h) => h.berhasil);
      const gagal = daftarHasil.filter((h) => !h.berhasil);

      expect(sukses).toHaveLength(1);
      expect(gagal).toHaveLength(1);
      if (!gagal[0]?.berhasil) {
        expect(gagal[0]?.kode).toBe('SLOT_TIDAK_TERSEDIA');
        expect(gagal[0]?.kembaliKeLangkah).toBe(4);
      }

      expect(await tiketRepo.semua()).toHaveLength(1);
      expect(slotRepo.semuaPersisten()).toHaveLength(1);
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(2);
    });

    it('P-34: kunciSlot melempar SlotTidakTersediaError setelah tiket tersimpan memicu kompensasi hapus tiket dan berkas', async () => {
      const { controller, jadwalService, penyimpananBerkas, tiketRepo } = setup();
      vi.spyOn(jadwalService, 'kunciSlot').mockRejectedValueOnce(new SlotTidakTersediaError());

      const hasil = await controller.kirimPengajuan(buatDataValid());

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'SLOT_TIDAK_TERSEDIA',
        pesan: PESAN_GAGAL.SLOT_TIDAK_TERSEDIA.pesan,
        kembaliKeLangkah: 4,
      });
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
    });

    it('P-40: 10a KTM .png mengembalikan KTM_TIDAK_VALID (kembaliKeLangkah=7)', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({ berkasKTM: buatUnggahanKTM({ namaFile: 'ktm.png', mimeType: 'image/png' }) }),
      );

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'KTM_TIDAK_VALID',
        pesan: PESAN_GAGAL.KTM_TIDAK_VALID.pesan,
        kembaliKeLangkah: 7,
      });
    });

    it('P-41: 10a KTM > 2 MB mengembalikan KTM_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({ berkasKTM: buatUnggahanKTM({ ukuranByte: BATAS_UKURAN_BYTE + 1 }) }),
      );
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('KTM_TIDAK_VALID');
    });

    it('P-42: 10a KTM null mengembalikan KTM_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid({ berkasKTM: null }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('KTM_TIDAK_VALID');
    });

    it('P-43: pada 10a tidak ada berkas tersimpan, tidak ada tiket, dan slot tidak terkunci', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup();
      await controller.kirimPengajuan(buatDataValid({ berkasKTM: null }));

      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });

    it('P-50: 10b surat .docx mengembalikan SURAT_PENGANTAR_TIDAK_VALID (kembaliKeLangkah=7)', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({
          berkasSuratPengantar: buatUnggahanSurat({
            namaFile: 'surat.docx',
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          }),
        }),
      );

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'SURAT_PENGANTAR_TIDAK_VALID',
        pesan: PESAN_GAGAL.SURAT_PENGANTAR_TIDAK_VALID.pesan,
        kembaliKeLangkah: 7,
      });
    });

    it('P-51: 10b surat > 2 MB mengembalikan SURAT_PENGANTAR_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({
          berkasSuratPengantar: buatUnggahanSurat({ ukuranByte: BATAS_UKURAN_BYTE + 1 }),
        }),
      );
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('SURAT_PENGANTAR_TIDAK_VALID');
    });

    it('P-52: 10b surat null mengembalikan SURAT_PENGANTAR_TIDAK_VALID tanpa efek samping', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid({ berkasSuratPengantar: null }));

      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('SURAT_PENGANTAR_TIDAK_VALID');
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });

    it('P-60: A-14 KTM dan surat sama-sama tidak valid melaporkan KTM_TIDAK_VALID terlebih dahulu', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({ berkasKTM: null, berkasSuratPengantar: null }),
      );
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('KTM_TIDAK_VALID');
    });

    it('P-61: NIM tidak valid dan slot terisi melaporkan NIM_TIDAK_VALID lebih dulu', async () => {
      const { controller, ssoService } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI })],
      });
      ssoService.daftarkanSesi('SESI-BAD-NIM', buatMahasiswa({ nim: '123' }));

      const hasil = await controller.kirimPengajuan(buatDataValid({ sessionSSO: 'SESI-BAD-NIM' }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('NIM_TIDAK_VALID');
    });

    it('P-62: slot terisi dan KTM tidak valid melaporkan SLOT_TIDAK_TERSEDIA lebih dulu', async () => {
      const { controller } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI })],
      });

      const hasil = await controller.kirimPengajuan(buatDataValid({ berkasKTM: null }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('SLOT_TIDAK_TERSEDIA');
    });

    it('P-63: pengajuan pertama ditolak 10a, pengajuan kedua dengan KTM benar sukses', async () => {
      const { controller } = setup();
      const gagal = await controller.kirimPengajuan(buatDataValid({ berkasKTM: null }));
      expect(gagal.berhasil).toBe(false);

      const sukses = await controller.kirimPengajuan(buatDataValid());
      expect(sukses.berhasil).toBe(true);
    });

    it('P-64: setelah 9a pemohon memilih slot lain yang kosong dan sukses', async () => {
      const { controller } = setup({
        slotAwal: [buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI })],
      });

      const gagal = await controller.kirimPengajuan(buatDataValid());
      expect(gagal.berhasil).toBe(false);

      const sukses = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '13:00', jamSelesai: '15:00' }),
      );
      expect(sukses.berhasil).toBe(true);
    });
  });

  describe('Validasi input & kegagalan sistem', () => {
    it('P-70: namaKegiatan kosong atau spasi mengembalikan INPUT_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid({ namaKegiatan: '   ' }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('INPUT_TIDAK_VALID');
    });

    it('P-71: jamMulai >= jamSelesai mengembalikan INPUT_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '11:00', jamSelesai: '11:00' }),
      );
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('INPUT_TIDAK_VALID');
    });

    it('P-72: interval di luar jam operasional mengembalikan INPUT_TIDAK_VALID', async () => {
      const { controller } = setup();
      const pagi = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '06:00', jamSelesai: '08:00' }),
      );
      const malam = await controller.kirimPengajuan(
        buatDataValid({ jamMulai: '20:00', jamSelesai: '22:00' }),
      );

      expect(pagi.berhasil).toBe(false);
      if (!pagi.berhasil) expect(pagi.kode).toBe('INPUT_TIDAK_VALID');
      expect(malam.berhasil).toBe(false);
      if (!malam.berhasil) expect(malam.kode).toBe('INPUT_TIDAK_VALID');
    });

    it('P-73: idRuangan tidak dikenal mengembalikan INPUT_TIDAK_VALID', async () => {
      const { controller } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid({ idRuangan: 'R-999' }));
      expect(hasil.berhasil).toBe(false);
      if (!hasil.berhasil) expect(hasil.kode).toBe('INPUT_TIDAK_VALID');
    });

    it('P-74: tanggal lampau (2026-12-08) ditolak INPUT_TIDAK_VALID; hari ini (2026-12-09) diterima', async () => {
      const { controller } = setup();
      const lampau = await controller.kirimPengajuan(buatDataValid({ tanggal: '2026-12-08' }));
      expect(lampau.berhasil).toBe(false);
      if (!lampau.berhasil) expect(lampau.kode).toBe('INPUT_TIDAK_VALID');

      const hariIni = await controller.kirimPengajuan(buatDataValid({ tanggal: '2026-12-09' }));
      expect(hariIni.berhasil).toBe(true);
    });

    it('P-75: format tanggal atau jam tidak valid mengembalikan INPUT_TIDAK_VALID', async () => {
      const { controller } = setup();
      const tglSalah = await controller.kirimPengajuan(buatDataValid({ tanggal: '2026-02-30' }));
      const jamSalah = await controller.kirimPengajuan(buatDataValid({ jamMulai: '9:00' }));

      expect(tglSalah.berhasil).toBe(false);
      if (!tglSalah.berhasil) expect(tglSalah.kode).toBe('INPUT_TIDAK_VALID');
      expect(jamSalah.berhasil).toBe(false);
      if (!jamSalah.berhasil) expect(jamSalah.kode).toBe('INPUT_TIDAK_VALID');
    });

    it('P-80: sesi SSO tidak valid mengembalikan SESI_SSO_TIDAK_VALID tanpa efek samping', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup();
      const hasil = await controller.kirimPengajuan(buatDataValid({ sessionSSO: 'TIDAK-ADA' }));

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'SESI_SSO_TIDAK_VALID',
        pesan: PESAN_GAGAL.SESI_SSO_TIDAK_VALID.pesan,
        kembaliKeLangkah: null,
      });
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });

    it('P-81: PenyimpananBerkas.simpan gagal pada berkas kedua menghapus berkas pertama dan mengembalikan KESALAHAN_SISTEM', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup();
      penyimpananBerkas.aturGagalPadaSimpanKe(2);

      const hasil = await controller.kirimPengajuan(buatDataValid());

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'KESALAHAN_SISTEM',
        pesan: PESAN_GAGAL.KESALAHAN_SISTEM.pesan,
        kembaliKeLangkah: null,
      });
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });

    it('P-82: TiketRepository.simpan gagal menghapus berkas dan mengembalikan KESALAHAN_SISTEM tanpa mengunci slot', async () => {
      const { controller, penyimpananBerkas, tiketRepo, slotRepo } = setup();
      tiketRepo.aturGagalSimpan(new Error('Simulasi error DB'));

      const hasil = await controller.kirimPengajuan(buatDataValid());

      expect(hasil).toEqual({
        berhasil: false,
        kode: 'KESALAHAN_SISTEM',
        pesan: PESAN_GAGAL.KESALAHAN_SISTEM.pesan,
        kembaliKeLangkah: null,
      });
      expect(penyimpananBerkas.jumlahTersimpan()).toBe(0);
      expect(await tiketRepo.semua()).toHaveLength(0);
      expect(slotRepo.semuaPersisten()).toHaveLength(0);
    });
  });
});
