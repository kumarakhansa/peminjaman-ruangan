import { describe, expect, it } from 'vitest';
import { StatusSlot } from '../../../src/domain/enums';
import { SlotJadwal } from '../../../src/domain/SlotJadwal';
import { SlotTidakTersediaError } from '../../../src/errors';
import { buatSlotJadwal } from '../../helpers/builders';

describe('Domain: SlotJadwal', () => {
  it('S-01: isTersedia() mengembalikan true untuk status KOSONG', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.KOSONG });
    expect(slot.isTersedia()).toBe(true);
  });

  it('S-02: isTersedia() mengembalikan false untuk status DIKUNCI', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.DIKUNCI });
    expect(slot.isTersedia()).toBe(false);
  });

  it('S-03: isTersedia() mengembalikan false untuk status TERPAKAI', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.TERPAKAI });
    expect(slot.isTersedia()).toBe(false);
  });

  it('S-04: kunci() mengubah status KOSONG menjadi DIKUNCI', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.KOSONG });
    slot.kunci();
    expect(slot.status).toBe(StatusSlot.DIKUNCI);
  });

  it('S-05: kunci() pada slot DIKUNCI melempar SlotTidakTersediaError', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.DIKUNCI });
    expect(() => slot.kunci()).toThrow(SlotTidakTersediaError);
  });

  it('S-06: kunci() pada slot TERPAKAI melempar SlotTidakTersediaError', () => {
    const slot = buatSlotJadwal({ status: StatusSlot.TERPAKAI });
    expect(() => slot.kunci()).toThrow(SlotTidakTersediaError);
  });

  it('S-07: konstruktor menolak jamMulai >= jamSelesai', () => {
    expect(() => buatSlotJadwal({ jamMulai: '11:00', jamSelesai: '11:00' })).toThrow();
    expect(() => buatSlotJadwal({ jamMulai: '12:00', jamSelesai: '11:00' })).toThrow();
  });

  it('S-08: beririsanDengan() true untuk irisan sebagian awal, sebagian akhir, terkandung, mengandung, dan identik', () => {
    const dasar = buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '12:00' });

    const irisanAwal = buatSlotJadwal({ idSlot: 'S2', jamMulai: '08:00', jamSelesai: '10:00' });
    const irisanAkhir = buatSlotJadwal({ idSlot: 'S3', jamMulai: '11:00', jamSelesai: '13:00' });
    const terkandung = buatSlotJadwal({ idSlot: 'S4', jamMulai: '10:00', jamSelesai: '11:00' });
    const mengandung = buatSlotJadwal({ idSlot: 'S5', jamMulai: '08:00', jamSelesai: '13:00' });
    const identik = buatSlotJadwal({ idSlot: 'S6', jamMulai: '09:00', jamSelesai: '12:00' });

    expect(dasar.beririsanDengan(irisanAwal)).toBe(true);
    expect(dasar.beririsanDengan(irisanAkhir)).toBe(true);
    expect(dasar.beririsanDengan(terkandung)).toBe(true);
    expect(dasar.beririsanDengan(mengandung)).toBe(true);
    expect(dasar.beririsanDengan(identik)).toBe(true);
  });

  it('S-09: beririsanDengan() false untuk interval yang hanya bersentuhan', () => {
    const pertama = buatSlotJadwal({ jamMulai: '09:00', jamSelesai: '10:00' });
    const kedua = buatSlotJadwal({ idSlot: 'S2', jamMulai: '10:00', jamSelesai: '11:00' });

    expect(pertama.beririsanDengan(kedua)).toBe(false);
    expect(kedua.beririsanDengan(pertama)).toBe(false);
  });

  it('S-10: beririsanDengan() false untuk ruangan berbeda atau tanggal berbeda', () => {
    const dasar = buatSlotJadwal({ idRuangan: 'R-01', tanggal: '2026-12-15', jamMulai: '09:00', jamSelesai: '11:00' });
    const bedaRuangan = buatSlotJadwal({
      idSlot: 'S2',
      idRuangan: 'R-02',
      tanggal: '2026-12-15',
      jamMulai: '09:00',
      jamSelesai: '11:00',
    });
    const bedaTanggal = buatSlotJadwal({
      idSlot: 'S3',
      idRuangan: 'R-01',
      tanggal: '2026-12-16',
      jamMulai: '09:00',
      jamSelesai: '11:00',
    });

    expect(dasar.beririsanDengan(bedaRuangan)).toBe(false);
    expect(dasar.beririsanDengan(bedaTanggal)).toBe(false);
  });

  it('konstruktor menolak idSlot, idRuangan, atau tanggal tidak valid', () => {
    expect(
      () =>
        new SlotJadwal({
          idSlot: '',
          idRuangan: 'R-01',
          tanggal: '2026-12-15',
          jamMulai: '09:00',
          jamSelesai: '10:00',
          status: StatusSlot.KOSONG,
        }),
    ).toThrow();
    expect(() => buatSlotJadwal({ idRuangan: '  ' })).toThrow();
    expect(() => buatSlotJadwal({ tanggal: '2026-02-30' })).toThrow();
  });
});
