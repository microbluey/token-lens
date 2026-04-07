window.ApiProviders = window.ApiProviders || {};

window.ApiProviders.newapi = {
  id: 'newapi',
  name: 'New-API Proxy',
  requiresUrl: true,
  urlPlaceholder: 'Base URL (e.g. https://api.xxx.com)',
  keyLink: null,
  
  async fetchUsage(apiKey, baseUrl, cachedData, logInfo) {
    let formattedUrl = (baseUrl || '').trim().replace(/\/$/, '');
    if (formattedUrl && !/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    // Security check: Warn users if they are sending API keys over unencrypted HTTP
    if (formattedUrl.startsWith('http://') && !formattedUrl.includes('localhost') && !formattedUrl.includes('127.0.0.1')) {
      console.warn(`[Security Warning] You are sending an API key over unencrypted HTTP to ${formattedUrl}. This is susceptible to interception.`);
    }

    logInfo(`Fetching New-API: ${formattedUrl}/api/usage/token/`);
    const response = await fetch(`${formattedUrl}/api/usage/token/`, {
      method: 'GET',
      redirect: 'follow',
      headers: { 
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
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
    if (json.success === false || !json.data) {
      throw new Error(`Invalid Response: ${JSON.stringify(json).substring(0, 50)}...`);
    }
    
    const d = json.data;
    const total_available = d.total_available || 0;
    const total_granted = d.total_granted || 0;
    const total_used = d.total_used || 0;
    const unlimited_quota = d.unlimited_quota || false;
    
    const QUOTA_RATIO = 500000;
    const remainingUsd = total_available / QUOTA_RATIO;
    const limitUsd = total_granted / QUOTA_RATIO;
    const usedUsd = total_used / QUOTA_RATIO;
    
    return {
      unlimited: unlimited_quota,
      remaining: remainingUsd,
      used: usedUsd,
      limit: limitUsd,
      stats: [
        { label: 'Total Quota', value: `$${limitUsd.toFixed(2)}` },
        { label: 'Used Quota', value: `$${usedUsd.toFixed(2)}` },
        { label: 'Unlimited', value: unlimited_quota ? 'Yes' : 'No' }
      ]
    };
  }
};