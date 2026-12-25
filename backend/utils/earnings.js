// Seller earnings are held for EARNINGS_HOLD_DAYS (default 14) before reaching the
// seller's wallet, so a buyer can be refunded if the artwork turns out to be stolen.
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const holdDays = () => Number(process.env.EARNINGS_HOLD_DAYS ?? 14);

/** Create a hold inside an existing Prisma transaction (`tx`). */
const createHold = (tx, { sellerId, orderId, amount }) =>
  tx.earningHold.create({
    data: {
      sellerId,
      orderId,
      amount,
      releaseAt: new Date(Date.now() + holdDays() * 24 * 60 * 60 * 1000),
    },
  });

const ensureWallet = async (tx, userId) =>
  (await tx.wallet.findUnique({ where: { userId } })) ||
  tx.wallet.create({ data: { userId, amount: 0 } });

/** Pay out every hold whose time is up, unless its artwork is under dispute. */
const releaseDueHolds = async () => {
  const due = await prisma.earningHold.findMany({
    where: { status: "HELD", releaseAt: { lte: new Date() } },
    include: { order: { include: { art: true } } },
  });
  let released = 0;
  for (const hold of due) {
    if (hold.order.art.status === "DISPUTED") continue; // wait for the decision
    await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction so a hold is never paid twice
      const fresh = await tx.earningHold.updateMany({
        where: { id: hold.id, status: "HELD" },
        data: { status: "RELEASED" },
      });
      if (fresh.count !== 1) return;
      const wallet = await ensureWallet(tx, hold.sellerId);
      await tx.wallet.update({ where: { id: wallet.id }, data: { amount: { increment: hold.amount } } });
      released += 1;
    });
  }
  return released;
};

/**
 * Refund the buyer of an order in full (price including the platform's commission).
 * Money comes from the seller's held earnings; if they were already paid out, it is
 * taken back from the seller's wallet (as far as the balance allows).
 * Returns { refunded, recoveredFromSeller, shortfall }.
 */
const refundOrder = async (orderId) =>
  prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { hold: true, art: true } });
    if (!order || order.status === "refunded") return { refunded: 0, recoveredFromSeller: 0, shortfall: 0 };

    const buyerWallet = await ensureWallet(tx, order.userId);
    await tx.wallet.update({
      where: { id: buyerWallet.id },
      data: { amount: { increment: order.totalPrice } },
    });

    let recovered = 0;
    let shortfall = 0;
    if (order.hold?.status === "HELD") {
      await tx.earningHold.update({ where: { id: order.hold.id }, data: { status: "REFUNDED" } });
    } else if (order.hold?.status === "RELEASED") {
      const sellerWallet = await ensureWallet(tx, order.hold.sellerId);
      recovered = Math.min(sellerWallet.amount, order.hold.amount);
      shortfall = order.hold.amount - recovered;
      await tx.wallet.update({ where: { id: sellerWallet.id }, data: { amount: { decrement: recovered } } });
      await tx.earningHold.update({ where: { id: order.hold.id }, data: { status: "REFUNDED" } });
    }

    await tx.order.update({ where: { id: order.id }, data: { status: "refunded" } });
    return { refunded: order.totalPrice, recoveredFromSeller: recovered, shortfall };
  });

/** Pending (held) earnings for one seller. */
const getHoldsForSeller = (sellerId) =>
  prisma.earningHold.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
    include: { order: { include: { art: { select: { id: true, title: true } } } } },
  });

module.exports = { createHold, releaseDueHolds, refundOrder, getHoldsForSeller, holdDays };
