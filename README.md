# TokenLens

A sleek, glassmorphism-styled universal desktop widget for monitoring your LLM API usage and quota limits across multiple providers. Built with Electron.

<!-- 
TODO: Add screenshots here before pushing to GitHub!
Recommended images:
1. Main Widget View (Light/Dark Mode)
2. Mini Mode View
3. Setup / Add Account View
-->
![TokenLens Preview](https://via.placeholder.com/600x350.png?text=TokenLens+Screenshot+-+Add+Your+Image+Here)

## Features

- **Cross-Platform**: Fully supports macOS, Windows, and Linux.
- **Multi-Account Support**: Manage multiple API keys across different providers (OpenRouter, Custom New-API proxies, etc.).
- **Mini Mode**: Collapse the widget into a compact, unobtrusive pill-shape.
- **Glassmorphism UI**: Beautiful transparent blur effects that blend with your desktop.
- **Extensible Plugin System**: Easily add support for new API providers.
- **System Tray Integration**: Crisp native tray icon with quick access to show/hide the widget.

## Installation

1. Clone the repository:
   ```bash
   git https://github.com/microbluey/token-lens.git
   cd token-lens
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the application:
   ```bash
   npm start
   ```

## Build Executables

You can easily package TokenLens into standalone executables for different operating systems using `electron-builder`:

- **macOS** (`.dmg`, `.zip`):
  ```bash
  npm run build:mac
  ```
- **Windows** (`.exe` NSIS, Portable):
  ```bash
  npm run build:win
  ```
- **Linux** (`.AppImage`, `.deb`):
  ```bash
  npm run build:linux
  ```
- **All Platforms** (based on current OS):
  ```bash
  npm run build
  ```

Compiled applications will be generated in the `dist/` directory.

## Extending the Project (Adding New Providers)

The project is designed to be easily extensible. All API logic is decoupled from the UI and resides in the `providers/` directory.

To add a new API provider (e.g., OpenAI, Anthropic, or another proxy), simply create a new file `providers/your_new_provider.js` and add your logic to the `window.ApiProviders` registry:

```javascript
// providers/your_new_provider.js
window.ApiProviders = window.ApiProviders || {};

window.ApiProviders.your_new_provider = {
  id: 'your_new_provider',
  name: 'My Custom API',
  requiresUrl: false, // Set to true if the user needs to input a base URL
  keyLink: 'https://example.com/keys', // Optional link for users to get their key
  
  async fetchUsage(apiKey, baseUrl, cachedData, logInfo) {
    // 1. Fetch data from your API
    // 2. Parse the response
    // 3. Return the standardized object:
    return {
      unlimited: false,
      remaining: 50.00, // Remaining USD
      used: 10.00,      // Used USD
      limit: 60.00,     // Total Limit USD
      stats: [          // 3 extended stats to display in the UI
        { label: 'Today', value: '$1.00' },
        { label: 'Month', value: '$10.00' },
        { label: 'Total', value: '$50.00' }
      ]
    };
  }
};
```

Then, include your new script in `index.html`:

```html
<script src="./providers/your_new_provider.js"></script>
```

The UI will automatically generate the dropdown options, handle the forms, and update the circular progress rings based on your returned data.

## Built With

- [Electron](https://www.electronjs.org/)
- HTML / CSS / Vanilla JS
- Canvas (for crisp native Tray Icon rendering)

## License

MIT License
