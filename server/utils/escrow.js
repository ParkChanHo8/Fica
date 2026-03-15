// Escrow utility centralizes payout and fee calculations.
function calculateEscrow(baseAmount) {
  const amount = Number(baseAmount);
  const companyFee = amount * 0.2;
  const workerFee = amount * 0.05;
  const workerPayout = amount - workerFee;

  return {
    companyAmount: amount,
    heldAmount: amount,
    companyFee,
    workerFee,
    workerPayout,
    companyTotalCharge: amount + companyFee,
  };
}

module.exports = {
  calculateEscrow,
};
