import { Mahasiswa } from '../../domain/Mahasiswa';
import { SesiSsoTidakValidError } from '../../errors';
import { SSOService } from '../../ports/SSOService';

export class FakeSSOService implements SSOService {
  private readonly sesiMap = new Map<string, Mahasiswa>();

  daftarkanSesi(sessionSSO: string, mahasiswa: Mahasiswa): void {
    this.sesiMap.set(sessionSSO, mahasiswa);
  }

  async ambilProfil(sessionSSO: string): Promise<Mahasiswa> {
    const mahasiswa = this.sesiMap.get(sessionSSO);
    if (!mahasiswa) {
      throw new SesiSsoTidakValidError();
    }
    return mahasiswa;
  }
}
