import { StatusSlot } from '../../domain/enums';
import { SlotJadwal } from '../../domain/SlotJadwal';
import { TanggalISO } from '../../domain/waktu';
import { SlotJadwalRepository } from '../../ports/SlotJadwalRepository';

export class InMemorySlotJadwalRepository implements SlotJadwalRepository {
  private readonly slotMap = new Map<string, SlotJadwal>();

  constructor(daftarAwal: SlotJadwal[] = []) {
    for (const slot of daftarAwal) {
      if (slot.status === StatusSlot.DIKUNCI || slot.status === StatusSlot.TERPAKAI) {
        this.slotMap.set(slot.idSlot, slot);
      }
    }
  }

  async cariByRuanganDanTanggal(idRuangan: string, tanggal: TanggalISO): Promise<SlotJadwal[]> {
    const hasil: SlotJadwal[] = [];
    for (const slot of this.slotMap.values()) {
      if (
        slot.idRuangan === idRuangan &&
        slot.tanggal === tanggal &&
        (slot.status === StatusSlot.DIKUNCI || slot.status === StatusSlot.TERPAKAI)
      ) {
        hasil.push(slot);
      }
    }
    return hasil;
  }

  async simpanJikaTidakBentrok(slot: SlotJadwal): Promise<boolean> {
    // Check-and-insert dalam satu blok sinkron (tanpa await di antaranya) agar atomik.
    for (const tersimpan of this.slotMap.values()) {
      if (tersimpan.beririsanDengan(slot)) {
        return false;
      }
    }
    this.slotMap.set(slot.idSlot, slot);
    return true;
  }

  async hapus(idSlot: string): Promise<void> {
    this.slotMap.delete(idSlot);
  }

  semuaPersisten(): SlotJadwal[] {
    return Array.from(this.slotMap.values());
  }
}
