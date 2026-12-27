const axios = require('axios');

const USER_AGENT = 'AthenaeumLMS/2.0 (OpenAccessDigitalLibrary; contact: admin@library.com)';

const memoryCache = new Map();
const providerLastRequest = new Map();

const getCached = (key) => {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiry) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
};

const setCached = (key, data, ttlMs = 15 * 60 * 1000) => {
  // Keep cache bounded
  if (memoryCache.size > 500) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, { data, expiry: Date.now() + ttlMs });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Enforces polite per-provider rate limiting between outbound requests.
 */
const waitForRateLimit = async (providerName, minIntervalMs = 250) => {
  const last = providerLastRequest.get(providerName) || 0;
  const elapsed = Date.now() - last;
  if (elapsed < minIntervalMs) {
    await sleep(minIntervalMs - elapsed);
  }
  providerLastRequest.set(providerName, Date.now());
};

/**
 * Executes an HTTP GET with bounded retries, exponential backoff, and timeout.
 */
const requestWithRetry = async (providerName, url, options = {}) => {
  const {
    params,
    timeout = 12000,
    maxRetries = 2,
    minIntervalMs = 250,
    responseType = 'json',
    headers = {}
  } = options;

  let attempt = 0;
  let delay = 1000;

  while (attempt <= maxRetries) {
    try {
      await waitForRateLimit(providerName, minIntervalMs);
      const response = await axios.get(url, {
        params,
        timeout,
        responseType,
        maxRedirects: 5,
        headers: {
          'User-Agent': USER_AGENT,
          ...headers
        }
      });
      return response.data;
    } catch (err) {
      const status = err.response ? err.response.status : null;
      // Do not retry 4xx client errors except 429 Too Many Requests
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt >= maxRetries) {
        throw err;
      }
      const retryAfterSec = parseInt(err.response?.headers?.['retry-after'] || '0', 10);
      const backoffMs = retryAfterSec > 0
        ? Math.min(retryAfterSec * 1000, 15000)
        : (status === 429 ? delay * 2 : delay);
      attempt++;
      await sleep(backoffMs);
      delay *= 2;
    }
  }
};

module.exports = {
  USER_AGENT,
  getCached,
  setCached,
  sleep,
  requestWithRetry
};
