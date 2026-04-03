window.ApiProviders = window.ApiProviders || {};

window.ApiProviders.openrouter = {
  id: 'openrouter',
  name: 'OpenRouter',
  requiresUrl: false,
  keyLink: 'https://openrouter.ai/keys',
  
  async fetchUsage(apiKey, baseUrl, cachedData, logInfo) {
    logInfo("Fetching OpenRouter API...");
    const response = await fetch('https://openrouter.ai/api/v1/key', {
      method: 'GET',
      headers: { 
        'Authorization': `Bearer ${apiKey}`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      if (response.status === 429 && cachedData) {
        logInfo(`Rate limited (429), using cached data...`);
        return cachedData;
      }
      throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
    }
    
    const json = await response.json();
    if (!json.data) {
      throw new Error(`Invalid JSON structure: ${JSON.stringify(json).substring(0, 50)}...`);
    }
    
    const d = json.data;
    const limit = d.limit;
    const isUnlimited = limit === null;
    const used = isUnlimited ? d.usage : (limit - d.limit_remaining);
    
    return {
      unlimited: isUnlimited,
      remaining: isUnlimited ? null : d.limit_remaining,
      used: used,
      limit: isUnlimited ? null : limit,
      stats: [
        { label: 'Today', value: `$${d.usage_daily.toFixed(3)}` },
        { label: 'Month', value: `$${d.usage_monthly.toFixed(3)}` },
        { label: 'Total', value: `$${d.usage.toFixed(3)}` }
      ]
    };
  }
};