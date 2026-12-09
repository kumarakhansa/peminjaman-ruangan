import { Mahasiswa } from '../domain/Mahasiswa';

export interface SSOService {
  ambilProfil(sessionSSO: string): Promise<Mahasiswa>;
}
