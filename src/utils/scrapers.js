const axios = require('axios');
const cheerio = require('cheerio');
const { saveQuotes, getLatestQuotes } = require('../DB/database');

const CACHE_TTL = 60000; 
let cachedData = {
  quotes: null,
  timestamp: null
};

const REGION = process.env.REGION || 'ARS';

async function scrapeDolarAPI() {
  try {
    const { data } = await axios.get('https://dolarapi.com/v1/dolares/oficial');
    
    return {
      buy_price: parseFloat(data.compra),
      sell_price: parseFloat(data.venta),
      source: 'https://dolarapi.com'
    };
  } catch (error) {
    console.error('DolarAPI scraping error:', error.message);
    return null;
  }
}

async function scrapeBluelytics() {
  try {
    const { data } = await axios.get('https://api.bluelytics.com.ar/v2/latest');
    
    return {
      buy_price: parseFloat(data.oficial.value_buy),
      sell_price: parseFloat(data.oficial.value_sell),
      source: 'https://bluelytics.com.ar'
    };
  } catch (error) {
    console.error('Bluelytics scraping error:', error.message);
    return null;
  }
}

async function scrapeAmbito() {
  try {
    const { data } = await axios.get('https://www.ambito.com/contenidos/dolar.html', {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    const $ = cheerio.load(data);
    
    let buyPrice = null;
    let sellPrice = null;
    
    $('[data-indice="dolar oficial"]').each((i, elem) => {
      if (!buyPrice) {
        buyPrice = parseFloat($(elem).find('.compra .value').text().replace(',', '.'));
      }
      if (!sellPrice) {
        sellPrice = parseFloat($(elem).find('.venta .value').text().replace(',', '.'));
      }
    });
    
    if (!buyPrice || !sellPrice) {
      buyPrice = parseFloat($('.data-compra').first().text().replace(',', '.'));
      sellPrice = parseFloat($('.data-venta').first().text().replace(',', '.'));
    }
    
    if (buyPrice && sellPrice && !isNaN(buyPrice) && !isNaN(sellPrice)) {
      return {
        buy_price: buyPrice,
        sell_price: sellPrice,
        source: 'https://www.ambito.com/contenidos/dolar.html'
      };
    }
    
    return null;
  } catch (error) {
    console.error('Ambito scraping error:', error.message);
    return null;
  }
}

async function scrapeAwesomeAPI() {
  try {
    const { data } = await axios.get('https://economia.awesomeapi.com.br/last/USD-BRL');
    const rate = parseFloat(data.USDBRL.bid);
    
    return {
      buy_price: parseFloat((rate * 0.998).toFixed(2)),
      sell_price: parseFloat((rate * 1.002).toFixed(2)),
      source: 'https://economia.awesomeapi.com.br'
    };
  } catch (error) {
    console.error('AwesomeAPI scraping error:', error.message);
    return null;
  }
}

async function scrapeBCB() {
  try {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
    
    const { data } = await axios.get(
      `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarDia(dataCotacao=@dataCotacao)?@dataCotacao='${dateStr}'&$format=json`
    );
    
    if (data.value && data.value.length > 0) {
      const rate = data.value[0];
      return {
        buy_price: parseFloat(rate.cotacaoCompra),
        sell_price: parseFloat(rate.cotacaoVenda),
        source: 'https://www.bcb.gov.br'
      };
    }
    
    return null;
  } catch (error) {
    console.error('BCB scraping error:', error.message);
    return null;
  }
}

async function scrapeHGBrasil() {
  try {
    const { data } = await axios.get('https://api.hgbrasil.com/finance');
    
    if (data.results && data.results.currencies && data.results.currencies.USD) {
      const usd = data.results.currencies.USD;
      return {
        buy_price: parseFloat(usd.buy),
        sell_price: parseFloat(usd.sell),
        source: 'https://hgbrasil.com'
      };
    }
    
    return null;
  } catch (error) {
    console.error('HGBrasil scraping error:', error.message);
    return null;
  }
}

async function fetchQuotes() {
  let scrapers;
  
  if (REGION === 'BRL') {
    scrapers = [scrapeAwesomeAPI, scrapeBCB, scrapeHGBrasil];
    console.log('Fetching BRL quotes from 3 sources...');
  } else {
    scrapers = [scrapeDolarAPI, scrapeBluelytics, scrapeAmbito];
    console.log('Fetching ARS quotes from 3 sources...');
  }
  
  const results = await Promise.all(scrapers.map(scraper => scraper()));
  const validQuotes = results.filter(q => q !== null && !isNaN(q.buy_price) && !isNaN(q.sell_price));
  
  console.log(`Successfully fetched ${validQuotes.length} valid quotes`);
  
  if (validQuotes.length > 0) {
    await saveQuotes(validQuotes);
  }
  
  return validQuotes;
}

async function getQuotes() {
  const now = Date.now();
  
  if (cachedData.quotes && cachedData.timestamp && (now - cachedData.timestamp < CACHE_TTL)) {
    console.log('Returning cached quotes');
    return cachedData.quotes;
  }
  
  console.log('Cache expired or empty, fetching fresh quotes...');
  const quotes = await fetchQuotes();
  
  if (quotes.length === 0) {
    console.log('No quotes from scrapers, trying database fallback...');
    const dbQuotes = await getLatestQuotes();
    if (dbQuotes.length > 0) {
      console.log(`Returning ${dbQuotes.length} quotes from database`);
      return dbQuotes;
    }
  }
  
  cachedData.quotes = quotes;
  cachedData.timestamp = now;
  
  return quotes;
}

module.exports = {
  getQuotes,
  fetchQuotes
};