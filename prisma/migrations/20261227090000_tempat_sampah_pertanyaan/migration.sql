-- Tempat sampah pertanyaan survei: pertanyaan tambahan yang sudah punya jawaban dipindah ke sini, bukan dihapus.
-- Jawabannya tetap tersimpan sampai super admin menghapus permanen.
ALTER TABLE "SurveyQuestion" ADD COLUMN "deletedAt" TIMESTAMP(3);
