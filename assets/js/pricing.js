(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BodegaPricing = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const totals = [0, 6000, 11800, 17400, 22800, 28000, 33000];
  function quote(quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 999) throw new RangeError("Cantidad inválida");
    const total = quantity <= 6 ? totals[quantity] : quantity * 5500;
    return { quantity, total, unitPrice: quantity ? total / quantity : 0, savings: quantity * 6000 - total };
  }
  return { quote };
});
