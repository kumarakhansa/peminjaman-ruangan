import { TiketPengajuan } from '../domain/TiketPengajuan';

export interface TiketRepository {
  simpan(tiket: TiketPengajuan): Promise<void>;
  nomorSudahAda(nomor: string): Promise<boolean>;
  cariByNomor(nomor: string): Promise<TiketPengajuan | null>;
  hapus(nomor: string): Promise<void>;
  semua(): Promise<TiketPengajuan[]>;
}
