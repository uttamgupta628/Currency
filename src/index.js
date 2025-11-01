// index.js
const express = require('express');
const { setupDatabase } = require('./DB/database');
const { getQuotes } = require('./utils/scrapers');
const { calculateAverage, calculateSlippage } = require('./utils/utils');

const app = express();
const PORT = process.env.PORT || 3000;

setupDatabase();

app.get('/quotes', async (req, res) => {
  try {
    const quotes = await getQuotes();
    res.json(quotes);
  } catch (error) {
    console.error('Error in /quotes:', error);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

app.get('/average', async (req, res) => {
  try {
    const quotes = await getQuotes();
    const average = calculateAverage(quotes);
    res.json(average);
  } catch (error) {
    console.error('Error in /average:', error);
    res.status(500).json({ error: 'Failed to calculate average' });
  }
});

app.get('/slippage', async (req, res) => {
  try {
    const quotes = await getQuotes();
    const average = calculateAverage(quotes);
    const slippage = calculateSlippage(quotes, average);
    res.json(slippage);
  } catch (error) {
    console.error('Error in /slippage:', error);
    res.status(500).json({ error: 'Failed to calculate slippage' });
  }
});

app.get('/health', (req, res) => {
  const REGION = process.env.REGION || 'ARS';
  res.json({ status: 'ok', region: REGION });
});

app.listen(PORT, () => {
  console.log(`Currency Exchange API running on port ${PORT}`);
  console.log(`Region: ${process.env.REGION || 'ARS'}`);
});