import { describe, expect, it } from 'vitest';
import { BATAS_UKURAN_BYTE } from '../../../src/config';
import { ValidasiService } from '../../../src/services/ValidasiService';
import { buatUnggahanKTM, buatUnggahanSurat } from '../../helpers/builders';

describe('Service: ValidasiService', () => {
  const service = new ValidasiService();

  describe('validasiNIM', () => {
    it('V-01: mengembalikan true untuk NIM 15 digit angka', () => {
      expect(service.validasiNIM('235150200111001')).toBe(true);
    });

    it('V-02: mengembalikan false untuk NIM 14 digit', () => {
      expect(service.validasiNIM('23515020011100')).toBe(false);
    });

    it('V-03: mengembalikan false untuk NIM 16 digit', () => {
      expect(service.validasiNIM('2351502001110012')).toBe(false);
    });

    it('V-04: mengembalikan false untuk NIM 15 karakter dengan huruf atau simbol', () => {
      expect(service.validasiNIM('23515020011100A')).toBe(false);
      expect(service.validasiNIM('2351502001110-1')).toBe(false);
    });

    it('V-05: mengembalikan false untuk string kosong, null, atau undefined', () => {
      expect(service.validasiNIM('')).toBe(false);
      expect(service.validasiNIM(null)).toBe(false);
      expect(service.validasiNIM(undefined)).toBe(false);
    });

    it('V-06: mengembalikan false untuk NIM dengan spasi di awal, akhir, atau tengah', () => {
      expect(service.validasiNIM(' 235150200111001')).toBe(false);
      expect(service.validasiNIM('235150200111001 ')).toBe(false);
      expect(service.validasiNIM('2351502 0011100')).toBe(false);
    });

    it('V-07: mengembalikan true untuk NIM 15 digit dengan awalan nol', () => {
      expect(service.validasiNIM('000000000000001')).toBe(true);
    });

    it('V-08: mengembalikan false untuk NIM 15 digit non-ASCII (Arab-Indic)', () => {
      expect(service.validasiNIM('٢٣٥١٥٠٢٠٠١١١٠٠١')).toBe(false);
    });
  });

  describe('validasiBerkasKTM', () => {
    it('V-10: mengembalikan true untuk KTM .jpg + image/jpeg ukuran 1 MB', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm.jpg', mimeType: 'image/jpeg', ukuranByte: 1024 * 1024 });
      expect(service.validasiBerkasKTM(ktm)).toBe(true);
    });

    it('V-11: mengembalikan true untuk KTM .jpeg + image/jpeg', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm.jpeg', mimeType: 'image/jpeg' });
      expect(service.validasiBerkasKTM(ktm)).toBe(true);
    });

    it('V-12: mengembalikan true untuk KTM .JPG (huruf besar)', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'KTM.JPG', mimeType: 'image/jpeg' });
      expect(service.validasiBerkasKTM(ktm)).toBe(true);
    });

    it('V-13: mengembalikan true untuk KTM tepat 2.097.152 byte (2 MB)', () => {
      const ktm = buatUnggahanKTM({ ukuranByte: BATAS_UKURAN_BYTE });
      expect(service.validasiBerkasKTM(ktm)).toBe(true);
    });

    it('V-14: mengembalikan false untuk KTM 2.097.153 byte (2 MB + 1 byte)', () => {
      const ktm = buatUnggahanKTM({ ukuranByte: BATAS_UKURAN_BYTE + 1 });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-15: mengembalikan false untuk KTM .png', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm.png', mimeType: 'image/png' });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-16: mengembalikan false untuk KTM .pdf', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm.pdf', mimeType: 'application/pdf' });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-17: mengembalikan false untuk KTM ekstensi .jpg tetapi mimeType image/png', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm.jpg', mimeType: 'image/png' });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-18: mengembalikan false untuk KTM tanpa ekstensi', () => {
      const ktm = buatUnggahanKTM({ namaFile: 'ktm', mimeType: 'image/jpeg' });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-19: mengembalikan false untuk KTM ukuran 0 byte', () => {
      const ktm = buatUnggahanKTM({ ukuranByte: 0 });
      expect(service.validasiBerkasKTM(ktm)).toBe(false);
    });

    it('V-20: mengembalikan false untuk KTM null', () => {
      expect(service.validasiBerkasKTM(null)).toBe(false);
    });
  });

  describe('validasiBerkasSuratPengantar', () => {
    it('V-21: mengembalikan true untuk surat .pdf + application/pdf', () => {
      const surat = buatUnggahanSurat({ namaFile: 'surat.pdf', mimeType: 'application/pdf' });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(true);
    });

    it('V-22: mengembalikan true untuk surat tepat 2.097.152 byte (2 MB)', () => {
      const surat = buatUnggahanSurat({ ukuranByte: BATAS_UKURAN_BYTE });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(true);
    });

    it('V-23: mengembalikan false untuk surat 2.097.153 byte (2 MB + 1 byte)', () => {
      const surat = buatUnggahanSurat({ ukuranByte: BATAS_UKURAN_BYTE + 1 });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(false);
    });

    it('V-24: mengembalikan false untuk surat .docx', () => {
      const surat = buatUnggahanSurat({
        namaFile: 'surat.docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(false);
    });

    it('V-25: mengembalikan false untuk surat .jpg', () => {
      const surat = buatUnggahanSurat({ namaFile: 'surat.jpg', mimeType: 'image/jpeg' });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(false);
    });

    it('V-26: mengembalikan false untuk surat ekstensi .pdf tetapi mimeType tidak cocok', () => {
      const surat = buatUnggahanSurat({ namaFile: 'surat.pdf', mimeType: 'text/plain' });
      expect(service.validasiBerkasSuratPengantar(surat)).toBe(false);
    });

    it('V-27: mengembalikan false untuk surat null', () => {
      expect(service.validasiBerkasSuratPengantar(null)).toBe(false);
    });
  });
});
