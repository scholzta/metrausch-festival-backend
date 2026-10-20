/*
  Warnings:

  - You are about to drop the column `type` on the `tickets` table. All the data in the column will be lost.
  - Added the required column `kind_id` to the `tickets` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tickets" DROP COLUMN "type",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "guest_birthdate" DATE,
ADD COLUMN     "guest_name" TEXT,
ADD COLUMN     "kind_id" UUID NOT NULL;

-- DropEnum
DROP TYPE "TicketType";

-- CreateTable
CREATE TABLE "ticket_kinds" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price_cents" INTEGER NOT NULL,
    "valid_days" INTEGER[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticket_kinds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ticket_kinds_slug_key" ON "ticket_kinds"("slug");

-- CreateIndex
CREATE INDEX "tickets_user_id_idx" ON "tickets"("user_id");

-- CreateIndex
CREATE INDEX "tickets_kind_id_idx" ON "tickets"("kind_id");

-- CreateIndex
CREATE INDEX "tickets_order_id_idx" ON "tickets"("order_id");

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_kind_id_fkey" FOREIGN KEY ("kind_id") REFERENCES "ticket_kinds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
