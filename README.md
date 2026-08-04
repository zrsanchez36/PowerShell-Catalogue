# PowerShell Catalogue

A React + Vite app for organizing PowerShell snippets in a searchable catalogue.

## Features

- Browse built-in script examples by category
- Save your own scripts locally on the device
- Favorite, sort, search, import, and export custom entries
- Store script metadata like modules, safety level, notes, and sample output

## Requirements

- Node.js 20.19+ or 22.12+
- npm 9 or newer
- A modern browser such as Chrome, Edge, Firefox, or Safari

## Download the Project

You can get the app in either of these ways:

### Option 1: Download the ZIP

1. Download the project ZIP from GitHub.
2. Extract it to a folder on your computer.
3. Open a terminal in the extracted `PowerShell_Catalogue` folder.

### Option 2: Clone the Repository

```bash
git clone <your-repo-url>
cd PowerShell_Catalogue
```

## Run the App Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open the local Vite URL shown in your terminal, usually:

`http://localhost:5173`

## How to Use the App

- Browse built-in PowerShell examples in the sidebar and main catalogue view
- Use search, categories, tags, and sorting to find scripts quickly
- Click `Add Script` to save your own custom PowerShell snippets
- Favorite frequently used scripts so they are easy to find later
- Import existing script collections from JSON
- Export your custom scripts to JSON for backup or sharing

## Notes About Storage

- This app does not require a backend or user account
- In the browser, your custom scripts and favorites are saved locally in that browser
- In the desktop app, your custom scripts and favorites are saved in app storage on that device
- Saved snippets are stored as plaintext and are not encrypted
- Do not save passwords, API tokens, credentials, private keys, or other secrets in the catalogue
- If you switch devices or clear local data, your saved items may be lost unless you exported them first

## Build

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Desktop App (Tauri)

This project also has a Tauri desktop wrapper on the desktop branch.

### Extra Requirements for Desktop Builds

- Rust and Cargo
- Platform-specific build tools for your OS

### Run the Desktop App in Development

```bash
npm run tauri:dev
```

The desktop app uses native file dialogs for JSON import and export, and it saves your catalogue in the app's local storage directory.

### Build the Desktop App

```bash
npm run tauri:build
```

This creates desktop build output inside:

`src-tauri/target/`

## Project Structure

- `src/App.jsx`: the main PowerShell catalogue UI
- `src/components/`: reusable UI and catalogue components
- `src/data/catalogData.js`: built-in script data and static metadata
- `src/lib/catalog.js`: storage, normalization, filtering, and helper logic
- `src/main.jsx`: React entry point
- `src/styles.css`: global app styles
