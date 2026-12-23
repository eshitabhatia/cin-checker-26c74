# CIN and LLPIN Checker

A browser-based validation tool for checking the format of Indian **Corporate Identification Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)**.

The project provides a clean interface for pasting lists of identifiers, reviewing validation results, filtering entries, and exporting the results as CSV or JSON.

> This tool performs format validation only. A valid result does not confirm that a company or LLP exists. Always verify legal entities using official MCA master data.

## Features

- Validate multiple CIN and LLPIN values
- Support up to 10,000 entries per check
- Detect duplicates and option to hide repeated entries
- Display valid, warning, invalid, and unchecked statuses
- Expand CIN results to inspect their individual format components
- Option to treat unknown state or company class codes as errors
- Copy or download filtered results as CSV or JSON
- Display 50 results per page
- Process data locally in the browser
- Responsive interface for desktop and mobile devices

## Supported Formats

### CIN

A CIN contains 21 characters:

```text
U 72900 MH 2015 PTC 123456
```

| Section | Characters | Description |
|---|---:|---|
| Listing | 1 | `U` for unlisted or `L` for listed |
| NIC code | 5 | Industry classification |
| State/RoC code | 2 | State or Registrar of Companies code |
| Year | 4 | Incorporation year |
| Company class | 3 | Example: `PTC` or `PLC` |
| Serial number | 6 | Registration serial |

### LLPIN

An LLPIN contains three letters followed by four digits:

```text
AAB-1234
```

The hyphen is optional. Entered values are normalized before validation.

## Validation Results

| Status | Meaning |
|---|---|
| Valid | The identifier format is valid and no warnings were found |
| Valid, with warnings | The format passes but needs attention or verification |
| Invalid | One or more format or value checks failed |
| Not checked | The entry is recognized but is not validated by this tool |

The app reports:

- Length and character-position errors
- Unknown or non-standard state and company class codes
- Future or unrealistically old incorporation years
- Unlikely placeholder codes
- Duplicate identifiers
- GSTIN, PAN, FCRN, and two-ID input detection

## Tech Stack

- React 18
- TypeScript
- Vite
- Vitest
- Plain CSS

No backend or database is used. Entered identifiers remain in the browser and are not sent to a server.

## Getting Started

### Prerequisites

Install Node.js 18 or newer.

### 1. Clone the repository

```bash
git clone https://github.com/eshitabhatia/cin-checker.git
cd cin-checker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the Vitest test suite |
| `npm run build` | Create an optimized production build in `dist` |
| `npm run preview` | Preview the production build locally |

## Project Structure

```text
.
├── src/
│   ├── App.tsx          # Application layout and interactions
│   ├── rules.ts         # CIN and LLPIN validation logic
│   ├── rules.test.ts    # Validation unit tests
│   └── styles.css       # Interface styles
├── index.html
├── package.json
├── vite.config.js
└── netlify.toml
```

## Testing

Run all tests with:

```bash
npm test
```

The test suite covers sample CIN, LLPIN, duplicate, input-format, and invalid-value behavior.

## Deploying to Netlify

The repository includes a `netlify.toml` configuration:

- Build command: `npm run build`
- Publish directory: `dist`
- SPA redirect: `/` to `/index.html`

### GitHub-connected deployment

1. Push the repository to GitHub.
2. Open the Netlify import flow:
   <https://app.netlify.com/start/deploy?repository=https://github.com/eshitabhatia/cin-checker>
3. Sign in to Netlify and connect GitHub.
4. Select `eshitabhatia/cin-checker`.
5. Confirm the build and publish settings.
6. Deploy the site.

Future pushes to the configured branch will trigger automatic Netlify deployments.

## Deploying to Vercel

1. Import the GitHub repository in Vercel.
2. Select the Vite preset.
3. Leave the build command as `npm run build`.
4. Use `dist` as the output directory.

## Sources and Assumptions

- No official public MCA specification covering every format variation was used as the sole source.
- State, Registrar of Companies, and company class codes are based on secondary sources and observed usage.
- `TG/TS`, `OR/OD`, and `UR/UT` are treated as accepted equivalent codes.
- FCRNs are recognized but are not validated.
- FLLPIN values are not supported.
- Valid totals include entries marked as valid with warnings.
- A successful format check does not mean that the entity exists or is active.
