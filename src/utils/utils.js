function calculateAverage(quotes) {
  if (quotes.length === 0) {
    return { average_buy_price: 0, average_sell_price: 0 };
  }
  
  const totalBuy = quotes.reduce((sum, q) => sum + q.buy_price, 0);
  const totalSell = quotes.reduce((sum, q) => sum + q.sell_price, 0);
  
  return {
    average_buy_price: parseFloat((totalBuy / quotes.length).toFixed(2)),
    average_sell_price: parseFloat((totalSell / quotes.length).toFixed(2))
  };
}

function calculateSlippage(quotes, average) {
  return quotes.map(quote => {
    const buySlippage = ((quote.buy_price - average.average_buy_price) / average.average_buy_price);
    const sellSlippage = ((quote.sell_price - average.average_sell_price) / average.average_sell_price);
    
    return {
      buy_price_slippage: parseFloat(buySlippage.toFixed(4)),
      sell_price_slippage: parseFloat(sellSlippage.toFixed(4)),
      source: quote.source
    };
  });
}

module.exports = {
  calculateAverage,
  calculateSlippage
};