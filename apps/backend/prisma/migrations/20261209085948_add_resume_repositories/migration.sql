/*
  Warnings:

  - You are about to drop the column `analyzedRepoIds` on the `resumes` table. All the data in the column will be lost.
  - You are about to drop the column `failedRepoNames` on the `resumes` table. All the data in the column will be lost.
  - You are about to drop the column `sourceRepoIds` on the `resumes` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "ResumeRepositoryStatus" AS ENUM ('PENDING', 'ANALYZED', 'FAILED');

-- AlterTable
ALTER TABLE "resumes" DROP COLUMN "analyzedRepoIds",
DROP COLUMN "failedRepoNames",
DROP COLUMN "sourceRepoIds";

-- CreateTable
CREATE TABLE "resume_repositories" (
    "id" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "githubRepoId" TEXT NOT NULL,
    "repoFullName" TEXT NOT NULL,
    "status" "ResumeRepositoryStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "resume_repositories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "resume_repositories_resumeId_githubRepoId_key" ON "resume_repositories"("resumeId", "githubRepoId");

-- AddForeignKey
ALTER TABLE "resume_repositories" ADD CONSTRAINT "resume_repositories_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "resumes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
