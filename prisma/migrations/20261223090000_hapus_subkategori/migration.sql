-- Subkategori dihapus atas permintaan pemilik proyek (23 Des 2026). Isinya hanya data uji.
DELETE FROM "SurveyQuestion" WHERE "systemKey" = 'subcategory';
ALTER TABLE "Umkm" DROP COLUMN "subcategory";
