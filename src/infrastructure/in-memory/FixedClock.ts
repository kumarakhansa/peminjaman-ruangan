import { Clock } from '../../ports/Clock';

export class FixedClock implements Clock {
  private waktu: Date;

  constructor(waktu: Date) {
    this.waktu = new Date(waktu.getTime());
  }

  sekarang(): Date {
    return new Date(this.waktu.getTime());
  }

  aturWaktu(waktu: Date): void {
    this.waktu = new Date(waktu.getTime());
  }
}
