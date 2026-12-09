import { randomInt } from 'node:crypto';
import { RandomSource } from '../../ports/RandomSource';

export class SecureRandomSource implements RandomSource {
  angka6Digit(): number {
    return randomInt(0, 1_000_000);
  }
}
