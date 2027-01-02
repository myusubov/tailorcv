-- AlterTable
ALTER TABLE "certifications" ADD COLUMN     "idempotencyKey" TEXT;

-- AlterTable
ALTER TABLE "educations" ADD COLUMN     "idempotencyKey" TEXT;

-- AlterTable
ALTER TABLE "experiences" ADD COLUMN     "idempotencyKey" TEXT;

-- AlterTable
ALTER TABLE "languages" ADD COLUMN     "idempotencyKey" TEXT;

-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "idempotencyKey" TEXT;

-- AlterTable
ALTER TABLE "skill_groups" ADD COLUMN     "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "certifications_resumeId_idempotencyKey_key" ON "certifications"("resumeId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "educations_resumeId_idempotencyKey_key" ON "educations"("resumeId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "experiences_resumeId_idempotencyKey_key" ON "experiences"("resumeId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "languages_resumeId_idempotencyKey_key" ON "languages"("resumeId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "projects_resumeId_idempotencyKey_key" ON "projects"("resumeId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "skill_groups_resumeId_idempotencyKey_key" ON "skill_groups"("resumeId", "idempotencyKey");
