CREATE TABLE `CashTransaction` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('OWNER_WITHDRAWAL', 'OWNER_LOAN') NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `description` TEXT NOT NULL,
    `borrowerId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `occurredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CashTransaction_borrowerId_idx`(`borrowerId`),
    INDEX `CashTransaction_createdById_idx`(`createdById`),
    INDEX `CashTransaction_type_idx`(`type`),
    INDEX `CashTransaction_occurredAt_idx`(`occurredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CashRepayment` (
    `id` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(15,2) NOT NULL,
    `note` TEXT NOT NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `paidAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CashRepayment_transactionId_idx`(`transactionId`),
    INDEX `CashRepayment_createdById_idx`(`createdById`),
    INDEX `CashRepayment_paidAt_idx`(`paidAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CashTransaction`
    ADD CONSTRAINT `CashTransaction_borrowerId_fkey` FOREIGN KEY (`borrowerId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT `CashTransaction_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `CashRepayment`
    ADD CONSTRAINT `CashRepayment_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `CashTransaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT `CashRepayment_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
