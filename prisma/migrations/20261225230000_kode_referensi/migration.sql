BEGIN;
ALTER TABLE "Category" ADD COLUMN "referenceNo" SERIAL NOT NULL;
CREATE UNIQUE INDEX "Category_referenceNo_key" ON "Category"("referenceNo");
ALTER TABLE "BusinessScale" ADD COLUMN "referenceNo" SERIAL NOT NULL;
CREATE UNIQUE INDEX "BusinessScale_referenceNo_key" ON "BusinessScale"("referenceNo");
COMMIT;
