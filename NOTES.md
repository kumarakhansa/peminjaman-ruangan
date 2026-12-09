# Catatan Keputusan Teknis Tambahan (`NOTES.md`)

| ID | Masalah | Keputusan | Alasan |
|----|---------|-----------|--------|
| N-01 | `PengajuanController` membutuhkan kompensasi menghapus tiket yang sudah tersimpan ketika `JadwalService.kunciSlot` gagal (Bagian 8.2 & A-12), sementara konstruktor `PengajuanController` pada Bagian 6.4 menerima `TiketService` (bukan `TiketRepository` langsung). | Menambahkan metode `hapusTiket(nomorTiket: string): Promise<void>` pada `TiketService` yang mendelegasikan ke `TiketRepository.hapus`. | Mempertahankan batas lapisan dan signature konstruktor `PengajuanController` sesuai Bagian 6.4 sekaligus memenuhi kebutuhan rollback/kompensasi pada Bagian 8.2. |
