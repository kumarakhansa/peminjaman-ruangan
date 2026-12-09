import { describe, expect, it } from 'vitest';
import { StatusTiket } from '../../../src/domain/enums';
import { GagalGenerateNomorTiketError, NomorTiketSudahAdaError } from '../../../src/errors';
import { FixedClock } from '../../../src/infrastructure/in-memory/FixedClock';
import { InMemoryTiketRepository } from '../../../src/infrastructure/in-memory/InMemoryTiketRepository';
import { TiketService } from '../../../src/services/TiketService';
import {
  buatBerkasKTM,
  buatBerkasSurat,
  buatTiket,
  FIXTURE_NIM_VALID,
  FIXTURE_WAKTU_SEKARANG,
} from '../../helpers/builders';
import { FakeRandomSource } from '../../helpers/fakes';

describe('Service: TiketService', () => {
  const buatService = (urutanAngka = [123456]) => {
    const repo = new InMemoryTiketRepository();
    const random = new FakeRandomSource(urutanAngka);
    const clock = new FixedClock(FIXTURE_WAKTU_SEKARANG);
    const service = new TiketService(repo, random, clock);
    return { repo, random, clock, service };
  };

  it('K-01: generateNomorTiket menghasilkan string 6 digit', async () => {
    const { service } = buatService([543210]);
    const nomor = await service.generateNomorTiket();
    expect(nomor).toMatch(/^[0-9]{6}$/);
    expect(nomor).toBe('543210');
  });

  it('K-02: random 42 menghasilkan "000042" (zero-pad)', async () => {
    const { service } = buatService([42]);
    const nomor = await service.generateNomorTiket();
    expect(nomor).toBe('000042');
  });

  it('K-03: bentrok nomor mengulang dan mengembalikan nomor unik berikutnya', async () => {
    const { repo, service } = buatService([111111, 222222]);
    await repo.simpan(buatTiket({ nomorTiket: '111111' }));

    const nomor = await service.generateNomorTiket();
    expect(nomor).toBe('222222');
  });

  it('K-04: bentrok terus-menerus lebih dari 10 kali melempar GagalGenerateNomorTiketError', async () => {
    const { repo, service } = buatService([999999]);
    await repo.simpan(buatTiket({ nomorTiket: '999999' }));

    await expect(service.generateNomorTiket()).rejects.toThrow(GagalGenerateNomorTiketError);
  });

  it('K-05 & K-06: buatTiket menyimpan tiket berstatus DIAJUKAN dengan waktuDiajukan dari Clock', async () => {
    const { repo, service } = buatService();

    const tiket = await service.buatTiket({
      nomorTiket: '654321',
      nim: FIXTURE_NIM_VALID,
      idSlot: 'SLOT-1',
      namaKegiatan: 'Seminar Nasional',
      berkas: [buatBerkasKTM(), buatBerkasSurat()],
    });

    expect(tiket.status).toBe(StatusTiket.DIAJUKAN);
    expect(tiket.waktuDiajukan).toEqual(FIXTURE_WAKTU_SEKARANG);
    expect(await repo.cariByNomor('654321')).toBe(tiket);
  });

  it('K-07: buatTiket dengan nomor yang sudah ada ditolak', async () => {
    const { repo, service } = buatService();
    await repo.simpan(buatTiket({ nomorTiket: '123456' }));

    await expect(
      service.buatTiket({
        nomorTiket: '123456',
        nim: FIXTURE_NIM_VALID,
        idSlot: 'SLOT-2',
        namaKegiatan: 'Workshop',
        berkas: [buatBerkasKTM(), buatBerkasSurat()],
      }),
    ).rejects.toThrow(NomorTiketSudahAdaError);
  });
});
