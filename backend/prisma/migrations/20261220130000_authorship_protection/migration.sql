-- AlterTable
ALTER TABLE `User` ADD COLUMN `strikes` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `uploadBanUntil` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Arts` MODIFY `status` ENUM('LIVE', 'DRAFT', 'SOLD', 'REJECTED', 'UNDER_REVIEW', 'DISPUTED', 'REMOVED') NOT NULL,
    ADD COLUMN `differenceHash` VARCHAR(191) NULL,
    ADD COLUMN `matchedArtId` INTEGER NULL,
    ADD COLUMN `matchDistance` INTEGER NULL,
    ADD COLUMN `reviewReason` VARCHAR(191) NULL,
    ADD COLUMN `webMatches` JSON NULL,
    ADD COLUMN `proofFiles` JSON NULL,
    ADD COLUMN `isRelisting` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `authorshipCorrected` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `Dispute` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `claimantId` INTEGER NOT NULL,
    `claimedArtId` INTEGER NOT NULL,
    `claimantArtId` INTEGER NULL,
    `message` TEXT NOT NULL,
    `links` JSON NULL,
    `evidence` JSON NULL,
    `response` TEXT NULL,
    `responseEvidence` JSON NULL,
    `status` ENUM('OPEN', 'UPHELD', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    `previousStatus` ENUM('LIVE', 'DRAFT', 'SOLD', 'REJECTED', 'UNDER_REVIEW', 'DISPUTED', 'REMOVED') NOT NULL,
    `adminNote` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolvedAt` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EarningHold` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sellerId` INTEGER NOT NULL,
    `orderId` INTEGER NOT NULL,
    `amount` DOUBLE NOT NULL,
    `releaseAt` DATETIME(3) NOT NULL,
    `status` ENUM('HELD', 'RELEASED', 'REFUNDED') NOT NULL DEFAULT 'HELD',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `EarningHold_orderId_key`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Dispute` ADD CONSTRAINT `Dispute_claimantId_fkey` FOREIGN KEY (`claimantId`) REFERENCES `User`(`userid`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dispute` ADD CONSTRAINT `Dispute_claimedArtId_fkey` FOREIGN KEY (`claimedArtId`) REFERENCES `Arts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dispute` ADD CONSTRAINT `Dispute_claimantArtId_fkey` FOREIGN KEY (`claimantArtId`) REFERENCES `Arts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EarningHold` ADD CONSTRAINT `EarningHold_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `User`(`userid`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EarningHold` ADD CONSTRAINT `EarningHold_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
