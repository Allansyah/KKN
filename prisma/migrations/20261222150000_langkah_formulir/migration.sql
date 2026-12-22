-- Kategori pertanyaan menjadi langkah formulir. Data lama dipertahankan:
-- kategori yang sudah ada menjadi langkah buatan admin setelah langkah bawaan.
ALTER TABLE "QuestionGroup" RENAME TO "FormStep";
ALTER TABLE "FormStep" RENAME CONSTRAINT "QuestionGroup_pkey" TO "FormStep_pkey";
ALTER INDEX "QuestionGroup_name_key" RENAME TO "FormStep_name_key";
ALTER TABLE "FormStep" ADD COLUMN "key" TEXT, ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "FormStep_key_key" ON "FormStep"("key");
UPDATE "FormStep" SET "sortOrder" = "sortOrder" + 100;

ALTER TABLE "SurveyQuestion" DROP CONSTRAINT "SurveyQuestion_groupId_fkey";
ALTER TABLE "SurveyQuestion" RENAME COLUMN "groupId" TO "stepId";
ALTER INDEX "SurveyQuestion_groupId_idx" RENAME TO "SurveyQuestion_stepId_idx";
ALTER TABLE "SurveyQuestion" ADD CONSTRAINT "SurveyQuestion_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "FormStep"("id") ON DELETE SET NULL ON UPDATE CASCADE;
