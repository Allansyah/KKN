-- Isian formulir bawaan menjadi baris SurveyQuestion (systemKey), diisi seeder saat aplikasi berjalan.
ALTER TABLE "SurveyQuestion" ADD COLUMN "systemKey" TEXT;
CREATE UNIQUE INDEX "SurveyQuestion_systemKey_key" ON "SurveyQuestion"("systemKey");
-- Menyembunyikan kini per isian, bukan per langkah.
ALTER TABLE "FormStep" DROP COLUMN "hidden";
