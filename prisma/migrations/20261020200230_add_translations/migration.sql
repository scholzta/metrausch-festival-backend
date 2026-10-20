-- AlterTable
ALTER TABLE "bands" ADD COLUMN     "translations" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "faq_items" ADD COLUMN     "translations" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "merch_items" ADD COLUMN     "translations" JSONB NOT NULL DEFAULT '{}';
