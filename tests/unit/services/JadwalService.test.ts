import { describe, expect, it } from 'vitest';
import { StatusSlot } from '../../../src/domain/enums';
import { SlotTidakTersediaError } from '../../../src/errors';
import { InMemorySlotJadwalRepository } from '../../../src/infrastructure/in-memory/InMemorySlotJadwalRepository';
import { SequentialIdGenerator } from '../../../src/infrastructure/in-memory/SequentialIdGenerator';
import { JadwalService } from '../../../src/services/JadwalService';
import { buatSlotJadwal, FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL } from '../../helpers/builders';

describe('Service: JadwalService', () => {
  const buatService = (slotAwal = [] as ReturnType<typeof buatSlotJadwal>[]) => {
    const repo = new InMemorySlotJadwalRepository(slotAwal);
    const idGen = new SequentialIdGenerator();
    const service = new JadwalService(repo, idGen);
    return { repo, idGen, service };
  };

  describe('ambilSlot', () => {
    it('J-01: tanpa booking mengembalikan satu slot KOSONG 07:00-21:00', async () => {
      const { service } = buatService();
      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);

      expect(slots).toHaveLength(1);
      expect(slots[0]?.jamMulai).toBe('07:00');
      expect(slots[0]?.jamSelesai).toBe('21:00');
      expect(slots[0]?.status).toBe(StatusSlot.KOSONG);
      expect(slots[0]?.idSlot).toBe(`VIRTUAL:${FIXTURE_ID_RUANGAN}:${FIXTURE_TANGGAL}:07:00-21:00`);
    });

    it('J-02: satu slot DIKUNCI 09:00-11:00 menghasilkan KOSONG 07-09, DIKUNCI 09-11, KOSONG 11-21 terurut', async () => {
      const { service } = buatService([
        buatSlotJadwal({ idSlot: 'S1', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);

      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(slots.map((s) => [s.jamMulai, s.jamSelesai, s.status])).toEqual([
        ['07:00', '09:00', StatusSlot.KOSONG],
        ['09:00', '11:00', StatusSlot.DIKUNCI],
        ['11:00', '21:00', StatusSlot.KOSONG],
      ]);
    });

    it('J-03: campuran DIKUNCI dan TERPAKAI ditampilkan dengan status masing-masing', async () => {
      const { service } = buatService([
        buatSlotJadwal({ idSlot: 'S2', jamMulai: '13:00', jamSelesai: '15:00', status: StatusSlot.TERPAKAI }),
        buatSlotJadwal({ idSlot: 'S1', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);

      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(slots.map((s) => [s.jamMulai, s.jamSelesai, s.status])).toEqual([
        ['07:00', '09:00', StatusSlot.KOSONG],
        ['09:00', '11:00', StatusSlot.DIKUNCI],
        ['11:00', '13:00', StatusSlot.KOSONG],
        ['13:00', '15:00', StatusSlot.TERPAKAI],
        ['15:00', '21:00', StatusSlot.KOSONG],
      ]);
    });

    it('J-04: hanya slot milik ruangan dan tanggal yang diminta yang dipertimbangkan', async () => {
      const { service } = buatService([
        buatSlotJadwal({
          idSlot: 'S-LAIN-RUANG',
          idRuangan: 'R-02',
          tanggal: FIXTURE_TANGGAL,
          jamMulai: '09:00',
          jamSelesai: '11:00',
          status: StatusSlot.DIKUNCI,
        }),
        buatSlotJadwal({
          idSlot: 'S-LAIN-TGL',
          idRuangan: FIXTURE_ID_RUANGAN,
          tanggal: '2026-12-16',
          jamMulai: '09:00',
          jamSelesai: '11:00',
          status: StatusSlot.TERPAKAI,
        }),
      ]);

      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(slots).toHaveLength(1);
      expect(slots[0]?.status).toBe(StatusSlot.KOSONG);
    });

    it('J-05: dua slot yang bersentuhan tidak menghasilkan celah KOSONG berdurasi nol', async () => {
      const { service } = buatService([
        buatSlotJadwal({ idSlot: 'S1', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
        buatSlotJadwal({ idSlot: 'S2', jamMulai: '11:00', jamSelesai: '13:00', status: StatusSlot.TERPAKAI }),
      ]);

      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(slots.map((s) => [s.jamMulai, s.jamSelesai, s.status])).toEqual([
        ['07:00', '09:00', StatusSlot.KOSONG],
        ['09:00', '11:00', StatusSlot.DIKUNCI],
        ['11:00', '13:00', StatusSlot.TERPAKAI],
        ['13:00', '21:00', StatusSlot.KOSONG],
      ]);
    });

    it('J-06: hari penuh (07:00-21:00 terisi) tidak menghasilkan slot KOSONG', async () => {
      const { service } = buatService([
        buatSlotJadwal({ idSlot: 'S1', jamMulai: '07:00', jamSelesai: '21:00', status: StatusSlot.TERPAKAI }),
      ]);

      const slots = await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(slots).toHaveLength(1);
      expect(slots[0]?.status).toBe(StatusSlot.TERPAKAI);
    });

    it('J-07: slot virtual KOSONG tidak tersimpan di repository', async () => {
      const { repo, service } = buatService();
      await service.ambilSlot(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL);
      expect(repo.semuaPersisten()).toHaveLength(0);
    });
  });

  describe('cekKetersediaan', () => {
    it('J-10: true pada ruangan kosong', async () => {
      const { service } = buatService();
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        true,
      );
    });

    it('J-11: false untuk interval identik dengan slot terisi', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        false,
      );
    });

    it('J-12: false untuk irisan sebagian di awal', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '08:00', '10:00')).toBe(
        false,
      );
    });

    it('J-13: false untuk irisan sebagian di akhir', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '10:00', '12:00')).toBe(
        false,
      );
    });

    it('J-14: false untuk interval terkandung di dalam slot terisi', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '12:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '10:00', '11:00')).toBe(
        false,
      );
    });

    it('J-15: false untuk interval yang mengandung slot terisi', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '10:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '12:00')).toBe(
        false,
      );
    });

    it('J-16: true untuk interval yang hanya bersentuhan (11:00-12:00 setelah 09:00-11:00)', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '11:00', '12:00')).toBe(
        true,
      );
    });

    it('J-17: true untuk ruangan lain pada jam yang sama', async () => {
      const { service } = buatService([
        buatSlotJadwal({ idRuangan: 'R-02', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        true,
      );
    });

    it('J-18: true untuk tanggal lain pada jam yang sama', async () => {
      const { service } = buatService([
        buatSlotJadwal({ tanggal: '2026-12-16', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        true,
      );
    });

    it('J-19: false terhadap slot TERPAKAI', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.TERPAKAI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        false,
      );
    });

    it('J-20: false terhadap slot DIKUNCI', async () => {
      const { service } = buatService([
        buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      expect(await service.cekKetersediaan(FIXTURE_ID_RUANGAN, FIXTURE_TANGGAL, '09:00', '11:00')).toBe(
        false,
      );
    });
  });

  describe('kunciSlot', () => {
    it('J-30 & J-31: menyimpan slot dengan status DIKUNCI dan idSlot persisten serta mengembalikannya', async () => {
      const { repo, service } = buatService();
      const kandidat = buatSlotJadwal({ idSlot: 'KANDIDAT-1', status: StatusSlot.KOSONG });

      const terkunci = await service.kunciSlot(kandidat);

      expect(terkunci.status).toBe(StatusSlot.DIKUNCI);
      expect(terkunci.idSlot).toBe('KANDIDAT-1');
      expect(repo.semuaPersisten()).toHaveLength(1);
      expect(repo.semuaPersisten()[0]?.idSlot).toBe('KANDIDAT-1');
    });

    it('J-31: slot virtual mendapatkan idSlot persisten baru', async () => {
      const { repo, service } = buatService();
      const kandidat = buatSlotJadwal({
        idSlot: `VIRTUAL:${FIXTURE_ID_RUANGAN}:${FIXTURE_TANGGAL}:09:00-11:00`,
        status: StatusSlot.KOSONG,
      });

      const terkunci = await service.kunciSlot(kandidat);

      expect(terkunci.idSlot).toBe('SLOT-1');
      expect(repo.semuaPersisten()[0]?.idSlot).toBe('SLOT-1');
    });

    it('J-32: melempar SlotTidakTersediaError pada interval beririsan dan tidak menyimpan apa pun', async () => {
      const { repo, service } = buatService([
        buatSlotJadwal({ idSlot: 'S-AWAL', jamMulai: '09:00', jamSelesai: '11:00', status: StatusSlot.DIKUNCI }),
      ]);
      const kandidat = buatSlotJadwal({ idSlot: 'KANDIDAT-2', jamMulai: '10:00', jamSelesai: '12:00' });

      await expect(service.kunciSlot(kandidat)).rejects.toThrow(SlotTidakTersediaError);
      expect(repo.semuaPersisten()).toHaveLength(1);
    });

    it('J-33: dua kunciSlot konkuren pada interval sama menghasilkan tepat satu berhasil dan satu SlotTidakTersediaError', async () => {
      const { repo, service } = buatService();
      const kandidat1 = buatSlotJadwal({ idSlot: 'K1', jamMulai: '09:00', jamSelesai: '11:00' });
      const kandidat2 = buatSlotJadwal({ idSlot: 'K2', jamMulai: '09:00', jamSelesai: '11:00' });

      const hasil = await Promise.allSettled([
        service.kunciSlot(kandidat1),
        service.kunciSlot(kandidat2),
      ]);

      const sukses = hasil.filter((r) => r.status === 'fulfilled');
      const gagal = hasil.filter((r) => r.status === 'rejected');

      expect(sukses).toHaveLength(1);
      expect(gagal).toHaveLength(1);
      expect((gagal[0] as PromiseRejectedResult).reason).toBeInstanceOf(SlotTidakTersediaError);
      expect(repo.semuaPersisten()).toHaveLength(1);
    });

    it('J-34: input berstatus bukan KOSONG melempar SlotTidakTersediaError', async () => {
      const { repo, service } = buatService();
      const slotDikunci = buatSlotJadwal({ status: StatusSlot.DIKUNCI });

      await expect(service.kunciSlot(slotDikunci)).rejects.toThrow(SlotTidakTersediaError);
      expect(repo.semuaPersisten()).toHaveLength(0);
    });
  });
});
