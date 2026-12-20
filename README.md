# GP Blocker

A small Chrome extension that stops the GlobalProtect VPN client from opening a
login tab every time you log out. GlobalProtect launches a local page
(`.../PaloAltoNetworks/GlobalProtect/_samlpost_<number>.html`) that redirects to
your SSO login. While the extension is on, it closes that tab.

## Install

1. Clone this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and choose the repo folder.
4. Open the extension's **Details** and enable **Allow access to file URLs**.
   Chrome hides `file://` tab URLs from extensions without it, so blocking does
   not work otherwise. The popup warns you if it is off.
5. Pin the icon and click it to turn blocking on. It is **off by default**.

## Usage

- **Toggle:** the popup switch, or the shortcut (suggested `Alt+Shift+G`).
  The badge shows `ON`, `OFF` or `CAP`. To change the shortcut, use **Change**
  in the popup or open `chrome://extensions/shortcuts`.
- **Log:** the last 100 blocked or captured events. Query strings and fragments
  are never stored.
- **Fallback patterns:** extra regular expressions, one per line, matched
  case-insensitively against the full URL. Matching tabs are closed while the
  extension is on. Use them if the SSO page is still reached some other way.
- **Capture mode:** logs the URL chain of tabs opened from outside Chrome
  without closing them. Use it to find the URLs behind a redirect, then add a
  pattern.

## Limitations

- The tab is created before the extension can react, so it flashes briefly.
- If the blocked tab is the only one in its window, the window closes.
- While the extension is on, opening a matching page by hand is also blocked.
  Turn it off first if you need the real login page.
- Blocking the SAML post can affect re-login to the VPN. Turn the extension off
  when you want to sign in.
- Extensions are per Chrome profile. Install it in the profile GlobalProtect
  opens.
- Managed devices may block loading unpacked extensions.

## Development

No build step. Edit the files and reload the extension.

```bash
npm test
```

To try it without GlobalProtect, turn the extension on and open the stand-in
page:

```bash
open -a "Google Chrome" "file://$PWD/test/PaloAltoNetworks/GlobalProtect/_samlpost_9999.html"
```

The tab should close and the popup log should show a `blocked` entry.

## License

MIT
