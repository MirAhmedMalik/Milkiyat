const { HttpError } = require("./http");

// Every change to a balance goes through here, inside a transaction, so the
// balance and its ledger row can never disagree. The conditional update both
// locks the user row and refuses to overdraw it.
async function move(tx, { userId, type, amount, description, propertyId = null, createdAt }) {
  const value = Math.round(Number(amount) * 100) / 100;
  if (value < 0) {
    const r = await tx.user.updateMany({
      where: { id: userId, walletBalance: { gte: -value } },
      data: { walletBalance: { increment: value } },
    });
    if (!r.count) throw new HttpError(400, "Not enough balance in your wallet. Add funds first.");
  } else {
    await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: value } } });
  }
  const { walletBalance } = await tx.user.findUnique({ where: { id: userId }, select: { walletBalance: true } });
  return tx.transaction.create({
    data: { userId, type, amount: value, balance: walletBalance, description, propertyId, ...(createdAt ? { createdAt } : {}) },
  });
}

module.exports = { move };
