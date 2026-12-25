-- AlterTable
ALTER TABLE `Arts` ADD COLUMN `fileHash` VARCHAR(191) NULL,
    ADD COLUMN `perceptualHash` VARCHAR(191) NULL,
    ADD COLUMN `chainStatus` VARCHAR(191) NULL,
    ADD COLUMN `chainTxHash` VARCHAR(191) NULL,
    ADD COLUMN `chainRegisteredAt` DATETIME(3) NULL;
