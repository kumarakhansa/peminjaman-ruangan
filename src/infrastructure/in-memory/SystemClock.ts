import { Clock } from '../../ports/Clock';

export class SystemClock implements Clock {
  sekarang(): Date {
    return new Date();
  }
}
