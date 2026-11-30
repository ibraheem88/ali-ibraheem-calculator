# Bill Splitter

A calculator for a group that has eaten out together. One person pays the whole bill. The app works out what everyone else owes them, tax and tip included, either split evenly or by what each person ordered.

It is a React Native app built with Expo. The main way to run it is in a web browser (through React Native Web), on a computer or on a phone. It can also run in Expo Go, which is optional and needs a free Expo account.

## Who it is for, and why this calculator

Splitting a restaurant bill is a calculation people get wrong all the time. Tax and tip are shared unfairly, shared dishes are hard to divide, and the shares rarely add up to the bill, so the person who paid ends up a few cents or dollars short. I chose it because it is small enough to get completely right, and it has a real accuracy problem at its core: money has to be divided into whole cents and still add up exactly.

There are two roles (see [docs/app-roles.md](docs/app-roles.md)):

- **Payer:** paid the whole bill, also ate, and needs to know how much each person owes them.
- **Group Member:** owes the Payer and wants to check that their own amount is fair before paying.

What the app does:

- **Split evenly**, or **by item**, where each item is assigned to the people who had it and shared items are divided evenly between them.
- **Tax** is entered as the amount on the receipt. **Tip** is a percentage of the pre-tax subtotal. In by-item mode, tax and tip are shared in proportion to what each person ordered.
- **The shares always add up to exactly the bill total.** All calculation is done in whole cents. Leftover cents are given out by the largest remainder rule, and any rounding cent is shown in that person's breakdown.
- **A per-person breakdown**, and a "Copy summary" button so the Payer can send the result to the group.
- **Every invalid input gets a clear message, and no result is shown** until it is fixed.

## Documents

| Document | Contents |
| :-- | :-- |
| [docs/app-roles.md](docs/app-roles.md) | Who uses the app |
| [docs/jobs-to-be-done.md](docs/jobs-to-be-done.md) | Why they use it |
| [docs/user-stories.md](docs/user-stories.md) | User stories with acceptance criteria and status (S-1 to S-12 implemented, S-13 to S-15 not implemented) |
| `transcripts/` | The full Claude Code session transcript(s) |

## Prerequisites

- **Node.js 22.13 or later**: any of 22.13+, 24.3+, 26 or 27+. Expo SDK 58 and Vitest 5 do not support Node 20, 23 or 25. The exact range is in `package.json` under `engines`. Developed and tested with Node 22.17.0.
- **npm**, which comes with Node.
- **A current version of Chrome, Edge, Firefox or Safari.**
No accounts, API keys or cloud services are needed to run the app in a browser. The optional Expo Go route needs a free Expo account (see below).

## Install and start

```bash
npm install
npx expo start --web
```

This is the main way to run the app. It opens in your browser at http://localhost:8081. If it doesn't open on its own, go to that address, or press `w` in the terminal. The layout is designed for a phone. On a desktop browser it stays at phone width, and the browser's device toolbar (for example Chrome DevTools, iPhone size) shows it as it appears on a phone.

### In a phone's browser (no account needed)

With `npx expo start --web` running, open `http://<your computer's local IP address>:8081` in the phone's browser, for example `http://192.168.1.20:8081`. The phone and the computer must be on the same Wi-Fi network. On macOS, `ipconfig getifaddr en0` prints the address. On Windows, `ipconfig` lists it as "IPv4 Address".

This is plain `http`, so the browser may block the clipboard. If "Copy summary" can't copy, the app says so and shows the summary in a text box to copy by hand (story S-12).

### In Expo Go (optional, needs a free Expo account)

At the time of writing, Expo Go on iOS will only open a project from the development server if you are signed in to the same free Expo account on the phone (in Expo Go) and in the terminal. The app itself uses no Expo services; the sign-in is only required to open it in Expo Go.

1. Install a recent version of **Expo Go** from the App Store or Google Play. The app uses Expo SDK 58.
2. Create a free account at expo.dev, and sign in to it in Expo Go.
3. In the project folder, run:

   ```bash
   npx expo login
   npx expo start
   ```

4. Scan the QR code in the terminal: with the Camera app on iOS, or from inside Expo Go on Android. The phone and the computer must be on the same Wi-Fi network. If the phone can't connect, for example on a guest or office network, run `npx expo start --tunnel` instead. Expo may ask to install `@expo/ngrok` the first time.

## Tests and checks

```bash
npm test            # Vitest: 174 tests for the calculation module
npm run typecheck   # TypeScript, strict mode
npm run lint        # oxlint
```

The tests are in `src/split/*.test.ts` and are grouped by user story. Most of them use the exact numbers from the acceptance criteria. `properties.test.ts` also checks 3,000 random bills from 0.01 up to the limits, with a fixed seed so any failure can be reproduced. For each bill it checks that:

- the shares add up to the bill total
- what the Payer gets back equals what everyone else owes
- each person's breakdown adds up to their share
- even-split shares are never more than 0.01 apart

The tests cover the calculation, not the screens. During development, the UI was also checked by hand in a phone's browser, and in Chrome at phone size with a throwaway Playwright script. It ran 33 checks drawn from the acceptance criteria, including live updates, switching modes, the 50-person limit and the copy summary fallback. That script is not part of this repository. The screens should be checked by hand against [docs/user-stories.md](docs/user-stories.md).

## Project structure

```
index.ts               Expo entry point
src/App.tsx            The screen: holds the bill and recalculates it on every change
src/ui/                UI components (React Native), plus copyText.ts for "Copy summary"
src/split/             The calculation, with no React and no UI
  money.ts             Reading typed amounts, tip in basis points, formatting
  allocate.ts          The largest remainder rule
  calculate.ts         Validation, even and by-item split, all error messages
  summary.ts           Breakdown lines and the copy summary text
  names.ts             Default names ("Person 2", "Item 1") and the 50-person limit
docs/                  Product documents
```

## AI tool and model

- **Tool:** Claude Code, in its VS Code extension
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)

All code and the first drafts of the documents were written by the AI. I directed the work, reviewed each step and asked for corrections. The full session is in `transcripts/`.

## Code changed by hand

None. Every change to the code was made by the AI tool in the recorded session.

## Assumptions

- **One currency, 2 decimal places, no currency symbol.** Amounts are shown like `1,234.50`.
- **Decimal point or decimal comma.** A comma followed by 1 or 2 final digits is the decimal point (`12,50` is 12.50), because phones in many regions put a comma on the decimal keypad. A trailing comma (`12,`) is accepted like `12.`, so there is no error while typing. Any other comma is rejected, because `1,000` could mean one thousand or one. Thousands separators are not accepted.
- **Limits.**
  - Each amount and the item subtotal can be at most 100,000.00.
  - The tip is 0% to 100%, with up to 2 decimal places.
  - There can be at most 50 people.
- **Tip.** The tip is a percentage of the pre-tax subtotal, rounded to the nearest cent, with half a cent rounding up. Tax is entered as an amount, not a rate.
- **The Payer also ate.** They are the first person in the list and pay their own share like everyone else. The app shows what they get back: the bill total minus their own share.
- **Shared items are split evenly** between the people who shared them. Uneven portions are story S-14, not implemented.
- **Rounding.**
  - Each exact share is rounded down to the cent. The leftover cents go one at a time to whoever lost the most in rounding; ties go to whoever is higher in the list.
  - Even split rounds once, on the bill total.
  - By item rounds twice, once for the items and once for tax and tip. Both rounds use each person's exact item amounts, so every share is within 2 cents of exact.
- **"Must never" means calculation guarantees, not permissions.** The app has no accounts and runs on one device, usually the Payer's phone, so nobody is restricted. The "They must never…" statements in [docs/app-roles.md](docs/app-roles.md) are guarantees about the result. For example, shares never add up to anything other than the bill total, and nobody is charged for an item they were not assigned.
- **Nothing is saved.** Reloading the page clears the bill. Saving is story S-13, not implemented.
- **English only.**

## Known issues

- **`npm audit` reports 3 moderate vulnerabilities**, all from one advisory in `minimatch` ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), a denial of service through crafted glob patterns). It is pulled in by `expo` → `@expo/fingerprint`. This package runs on the developer's machine when Expo fingerprints the project for builds, and it only reads glob patterns from the project's own config. It is not in the app: I checked the iOS and Android bundles and it is not there. The fix npm suggests (`npm audit fix --force`) would downgrade to Expo SDK 52, which current Expo Go does not support, so I left it until Expo ships an update.
- **No live URL.** The app is meant to be run locally with the commands above.
