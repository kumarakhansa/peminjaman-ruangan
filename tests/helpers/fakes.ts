import { RandomSource } from '../../src/ports/RandomSource';

export class FakeRandomSource implements RandomSource {
  private indeks = 0;

  constructor(private readonly urutanAngka: number[]) {
    if (urutanAngka.length === 0) {
      throw new Error('FakeRandomSource membutuhkan minimal satu angka.');
    }
  }

  angka6Digit(): number {
    const nilai = this.urutanAngka[this.indeks % this.urutanAngka.length]!;
    this.indeks += 1;
    return nilai;
  }
}
