import { SlotTidakTersediaError, ValidasiDomainError } from '../errors';
import { StatusSlot } from './enums';
import {
  apakahBeririsan,
  JamHHmm,
  parseJamKeMenit,
  TanggalISO,
  validasiFormatTanggal,
} from './waktu';

export interface DataSlotJadwal {
  readonly idSlot: string;
  readonly idRuangan: string;
  readonly tanggal: TanggalISO;
  readonly jamMulai: JamHHmm;
  readonly jamSelesai: JamHHmm;
  readonly status: StatusSlot;
}

export class SlotJadwal {
  readonly idSlot: string;
  readonly idRuangan: string;
  readonly tanggal: TanggalISO;
  readonly jamMulai: JamHHmm;
  readonly jamSelesai: JamHHmm;
  status: StatusSlot;

  constructor(data: DataSlotJadwal) {
    if (data.idSlot.trim().length === 0) {
      throw new ValidasiDomainError('idSlot tidak boleh kosong.');
    }
    if (data.idRuangan.trim().length === 0) {
      throw new ValidasiDomainError('idRuangan tidak boleh kosong.');
    }
    if (!validasiFormatTanggal(data.tanggal)) {
      throw new ValidasiDomainError(`Tanggal tidak valid: "${data.tanggal}".`);
    }
    const mulaiMenit = parseJamKeMenit(data.jamMulai);
    const selesaiMenit = parseJamKeMenit(data.jamSelesai);
    if (mulaiMenit >= selesaiMenit) {
      throw new ValidasiDomainError('jamMulai harus lebih awal daripada jamSelesai.');
    }

    this.idSlot = data.idSlot;
    this.idRuangan = data.idRuangan;
    this.tanggal = data.tanggal;
    this.jamMulai = data.jamMulai;
    this.jamSelesai = data.jamSelesai;
    this.status = data.status;
  }

  isTersedia(): boolean {
    return this.status === StatusSlot.KOSONG;
  }

  kunci(): void {
    if (this.status !== StatusSlot.KOSONG) {
      throw new SlotTidakTersediaError(
        `Slot ${this.idSlot} tidak dapat dikunci karena berstatus ${this.status}.`,
      );
    }
    this.status = StatusSlot.DIKUNCI;
  }

  beririsanDengan(lain: SlotJadwal): boolean {
    if (this.idRuangan !== lain.idRuangan || this.tanggal !== lain.tanggal) {
      return false;
    }
    return apakahBeririsan(this.jamMulai, this.jamSelesai, lain.jamMulai, lain.jamSelesai);
  }
}
