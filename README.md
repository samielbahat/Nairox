# Nairox

A desktop reader for cybersecurity news, public advisories and breach reports. Start with a short daily brief, explore coverage on a map and open the original report when you want the details.

**[Download for Windows x64](https://github.com/samielbahat/Nairox/releases/latest/download/Nairox-Setup-x64.exe)** · [Portable ZIP](https://github.com/samielbahat/Nairox/releases/latest/download/Nairox-Portable-x64.zip) · [Checksums](https://github.com/samielbahat/Nairox/releases/latest/download/SHA256SUMS.txt)

![The Nairox desktop with the news atlas, daily headlines, CVEs and topic counts](docs/dashboard.png)

*The screenshot uses the dated offline sample. The running app checks public feeds every 15 minutes.*

[All releases](https://github.com/samielbahat/Nairox/releases) · [Report an issue](https://github.com/samielbahat/Nairox/issues)

## Get started

1. On Windows 11 x64, run **Nairox-Setup-x64.exe**. Setup installs for your account and adds a Start menu shortcut. Python is included. The installer is unsigned.
2. Open **Nairox**. On first launch, confirm **English** or choose **العربية** for news. Turn off **Auto Translate** if you prefer to translate individual stories.
3. Open a story to read its excerpt, inspect a highlighted term or switch to the original wording. The source link opens the publisher's website.

For a portable copy, extract the entire ZIP and open **Nairox.exe**. Keep the included folders next to it. Close a running copy before updating.

## Read in either language

The interface and news translation both default to English. Use **Settings → Interface language** to switch the app layout. Use **Translate** in the toolbar to change news preferences independently. **Arabic originals** filters by the language of the published headline.

لتغيير لغة الواجهة افتح **Settings** واختر **العربية**. لترجمة الأخبار اضغط **Translate**، واختار **العربية** وفعّل **Auto Translate** واحفظ اختيارك. تقدر ترجع للنص الأصلي من ملخص الخبر.

## Explore the coverage

- **News atlas** links stories to countries they mention. Select a marker, rotate the globe or replay the past day. Pulses represent coverage. Positions are approximate and do not establish attack origin or live activity.
- **Daily brief** highlights up to five recent stories using rules, watch terms and publication times. Headlines and excerpts come from feeds. Dates use UTC.
- **CVEs** separates NVD publication dates from the dates CISA added entries to its Known Exploited Vulnerabilities catalog. Scores can be missing.
- **Watchlist and alerts** let you follow companies, keywords and countries, save stories and optionally enable notifications. Trends count available coverage, which may overlap across publishers.

## Data and privacy

The reader runs a local service on 127.0.0.1, normally on port 8622. It opens an Edge or Chrome app window, or your default browser. Keep the service local. The timestamp opens the feed status panel. Unavailable feeds can show cached results. **Sample** identifies the bundled offline data.

- The app contacts public news feeds, NVD and CISA. See [collector.py](collector.py) for the source list. No local AI model is required.
- Translation sends public headlines and excerpts to [MyMemory](https://mymemory.translated.net/doc/usagelimits.php) over the internet. Translations can contain mistakes. The original stays available if the service is unavailable or reaches its quota.
- The feed cache, translations and translation settings live in the Nairox/Public folder under Local AppData on Windows. Bookmarks, interface preferences and interests stay in your browser's local storage for this address. The public edition keeps its settings separate from earlier personal builds.
- Optional Discord alerts use a webhook kept in memory during the current service session. They send matching public headlines and source names when enabled. Never include webhook URLs or personal data in issues.
- To exit immediately, choose **Settings → Stop local app**. Otherwise the desktop service stops after about five minutes without a connected window. Uninstall from Windows Settings. User caches and browser preferences are retained.

## Run from source

Use Python 3.11 or newer. The reader uses only the Python standard library. On Windows, you can also run Start.cmd from the extracted source folder after installing Python.

~~~sh
python build.py
python -m unittest -v
python run.py
~~~

For the dated offline sample run with the --offline flag, or open the generated web/index.html directly. Run build.py again after editing the web files. The map library is bundled. Its optional rebuild uses d3-geo 3.1.2 and esbuild with the following command.

~~~sh
esbuild geo-entry.js --bundle --format=iife --global-name=Geo --outfile=web/geo-lib.js
~~~

## Build Windows packages

On Linux x64 with Python 3.11+, Zig 0.13.0 and NSIS 3 installed, run the following command from the project root.

~~~sh
python packaging/build_release.py
~~~

The script verifies the SHA-256 of the official Python 3.14.11 x64 embeddable archive, builds the launcher, and writes the installer, portable ZIP and checksums to dist/. Set NAIROX_PYTHON_ZIP to an existing official archive to build offline.

## License

[GNU AGPL v3](LICENSE). Nairox adapts the RSS parser and theme from [Watchpost](https://github.com/Phrourios/Watchpost). It is an independent project. See [NOTICE](NOTICE) and [GEO-LICENSE](GEO-LICENSE) for credits, data sources and third-party licenses.
