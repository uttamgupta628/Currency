const axios = require('axios');

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

async function testAPI() {
  try {
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    
    const quotesResponse = await axios.get(`${BASE_URL}/quotes`);
    quotesResponse.data.forEach((quote, index) => {
    });
    
    const averageResponse = await axios.get(`${BASE_URL}/average`);
    
    const slippageResponse = await axios.get(`${BASE_URL}/slippage`);
    slippageResponse.data.forEach((slip, index) => {
    });
    
    const start = Date.now();
    await axios.get(`${BASE_URL}/quotes`);
    const cachedTime = Date.now() - start;
    
  } catch (error) {
    process.exit(1);
  }
}

testAPI();