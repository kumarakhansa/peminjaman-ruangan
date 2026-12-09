import { IdGenerator } from '../../ports/IdGenerator';

export class SequentialIdGenerator implements IdGenerator {
  private readonly penghitungPerPrefix = new Map<string, number>();

  baru(prefix: string): string {
    const berikutnya = (this.penghitungPerPrefix.get(prefix) ?? 0) + 1;
    this.penghitungPerPrefix.set(prefix, berikutnya);
    return `${prefix}-${berikutnya}`;
  }
}
