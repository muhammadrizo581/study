-- DropForeignKey
ALTER TABLE "courses" DROP CONSTRAINT "courses_mentorId_fkey";

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
