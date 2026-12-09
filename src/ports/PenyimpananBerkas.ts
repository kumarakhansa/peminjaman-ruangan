import { JenisBerkas } from '../domain/enums';
import { BerkasUnggahan } from '../domain/types';

export interface PenyimpananBerkas {
  simpan(berkas: BerkasUnggahan, jenis: JenisBerkas): Promise<string>;
  hapus(lokasi: string): Promise<void>;
}
