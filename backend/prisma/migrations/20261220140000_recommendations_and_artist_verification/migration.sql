-- AlterTable
ALTER TABLE `User` ADD COLUMN `verificationStatus` VARCHAR(191) NULL,
    ADD COLUMN `verificationReport` JSON NULL,
    ADD COLUMN `verifiedAt` DATETIME(3) NULL,
    ADD COLUMN `trustScore` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `trustLevel` VARCHAR(191) NULL,
    ADD COLUMN `instagramUsername` VARCHAR(191) NULL,
    ADD COLUMN `instagramUserId` VARCHAR(191) NULL,
    ADD COLUMN `instagramLinkedAt` DATETIME(3) NULL,
    ADD COLUMN `instagramMatches` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `socialProfileUrl` VARCHAR(191) NULL,
    ADD COLUMN `socialCode` VARCHAR(191) NULL,
    ADD COLUMN `socialVerifiedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Arts` ADD COLUMN `chainRetries` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `features` JSON NULL;

-- AlterTable
ALTER TABLE `Dispute` ADD COLUMN `reminderSentAt` DATETIME(3) NULL,
    ADD COLUMN `escalatedAt` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `ArtInteraction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `artId` INTEGER NOT NULL,
    `type` ENUM('VIEW', 'CART', 'PURCHASE') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ArtInteraction_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `ArtInteraction_artId_idx`(`artId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ArtInteraction` ADD CONSTRAINT `ArtInteraction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`userid`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArtInteraction` ADD CONSTRAINT `ArtInteraction_artId_fkey` FOREIGN KEY (`artId`) REFERENCES `Arts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
