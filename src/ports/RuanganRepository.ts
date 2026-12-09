import { Ruangan } from '../domain/Ruangan';

export interface RuanganRepository {
  semua(): Promise<Ruangan[]>;
  cariById(id: string): Promise<Ruangan | null>;
}
