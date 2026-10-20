-- AlterTable
ALTER TABLE "merch_items" ADD COLUMN     "available_colors" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "order_merch_items" ADD COLUMN     "selected_color" TEXT;
