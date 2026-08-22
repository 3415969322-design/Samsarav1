-- CreateTable
CREATE TABLE "PythonLabProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentMissionId" TEXT NOT NULL DEFAULT 'identity',
    "completedMissionIds" JSONB NOT NULL DEFAULT '[]',
    "unlockedCapabilities" JSONB NOT NULL DEFAULT '[]',
    "codeByMission" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PythonLabProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PythonLabProgress_userId_key" ON "PythonLabProgress"("userId");

-- CreateIndex
CREATE INDEX "PythonLabProgress_updatedAt_idx" ON "PythonLabProgress"("updatedAt");

-- AddForeignKey
ALTER TABLE "PythonLabProgress" ADD CONSTRAINT "PythonLabProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
