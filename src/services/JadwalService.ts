import { JAM_OPERASIONAL, KonfigurasiJamOperasional } from '../config';
import { StatusSlot } from '../domain/enums';
import { SlotJadwal } from '../domain/SlotJadwal';
import {
  apakahBeririsan,
  JamHHmm,
  menitKeJam,
  parseJamKeMenit,
  TanggalISO,
} from '../domain/waktu';
import { SlotTidakTersediaError } from '../errors';
import { IdGenerator } from '../ports/IdGenerator';
import { SlotJadwalRepository } from '../ports/SlotJadwalRepository';

export class JadwalService {
  constructor(
    private readonly slotRepo: SlotJadwalRepository,
    private readonly idGenerator: IdGenerator,
    private readonly jamOperasional: KonfigurasiJamOperasional = JAM_OPERASIONAL,
  ) {}

  async ambilSlot(idRuangan: string, tanggal: TanggalISO): Promise<SlotJadwal[]> {
    const slotPersisten = await this.slotRepo.cariByRuanganDanTanggal(idRuangan, tanggal);
    const terurut = [...slotPersisten].sort(
      (a, b) => parseJamKeMenit(a.jamMulai) - parseJamKeMenit(b.jamMulai),
    );

    const hasil: SlotJadwal[] = [];
    let kursor = parseJamKeMenit(this.jamOperasional.mulai);
    const batasSelesai = parseJamKeMenit(this.jamOperasional.selesai);

    for (const slot of terurut) {
      const mulaiSlot = parseJamKeMenit(slot.jamMulai);
      const selesaiSlot = parseJamKeMenit(slot.jamSelesai);

      if (mulaiSlot > kursor && kursor < batasSelesai) {
        const akhirCelah = Math.min(mulaiSlot, batasSelesai);
        if (akhirCelah > kursor) {
          hasil.push(this.buatSlotVirtual(idRuangan, tanggal, kursor, akhirCelah));
        }
      }

      hasil.push(slot);
      kursor = Math.max(kursor, selesaiSlot);
    }

    if (kursor < batasSelesai) {
      hasil.push(this.buatSlotVirtual(idRuangan, tanggal, kursor, batasSelesai));
    }

    return hasil;
  }

  async cekKetersediaan(
    idRuangan: string,
    tanggal: TanggalISO,
    jamMulai: JamHHmm,
    jamSelesai: JamHHmm,
  ): Promise<boolean> {
    const slotPersisten = await this.slotRepo.cariByRuanganDanTanggal(idRuangan, tanggal);
    return !slotPersisten.some((slot) =>
      apakahBeririsan(jamMulai, jamSelesai, slot.jamMulai, slot.jamSelesai),
    );
  }

  async kunciSlot(slot: SlotJadwal): Promise<SlotJadwal> {
    if (slot.status !== StatusSlot.KOSONG) {
      throw new SlotTidakTersediaError(
        `Slot ${slot.idSlot} tidak dapat dikunci karena berstatus ${slot.status}.`,
      );
    }

    slot.kunci();
    const slotPersisten = new SlotJadwal({
      idSlot: slot.idSlot.startsWith('VIRTUAL:') ? this.idGenerator.baru('SLOT') : slot.idSlot,
      idRuangan: slot.idRuangan,
      tanggal: slot.tanggal,
      jamMulai: slot.jamMulai,
      jamSelesai: slot.jamSelesai,
      status: StatusSlot.DIKUNCI,
    });

    const berhasil = await this.slotRepo.simpanJikaTidakBentrok(slotPersisten);
    if (!berhasil) {
      throw new SlotTidakTersediaError(
        `Slot ${slot.jamMulai}-${slot.jamSelesai} pada ${slot.tanggal} sudah terisi.`,
      );
    }

    return slotPersisten;
  }

  private buatSlotVirtual(
    idRuangan: string,
    tanggal: TanggalISO,
    mulaiMenit: number,
    selesaiMenit: number,
  ): SlotJadwal {
    const jamMulai = menitKeJam(mulaiMenit);
    const jamSelesai = menitKeJam(selesaiMenit);
    return new SlotJadwal({
      idSlot: `VIRTUAL:${idRuangan}:${tanggal}:${jamMulai}-${jamSelesai}`,
      idRuangan,
      tanggal,
      jamMulai,
      jamSelesai,
      status: StatusSlot.KOSONG,
    });
  }
}
