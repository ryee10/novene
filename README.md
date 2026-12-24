# Novene — 1,000 Midnights of Loving You

Every night at **12:00 AM**, Novene unlocks **1 out of 1,000 romantic reasons** why I love you, sealed beneath an AES-256-GCM encrypted lock screen so only the person who knows your secret phrase can ever read it — even when hosted on free GitHub Pages.

## How Privacy Works
- Your unencrypted personal details (`private/config.mjs`), all 1,000 reasons (`private/chapters/`), and your secret passphrase (`.env.local`) are listed in `.gitignore` and **never pushed to GitHub**.
- Running `npm run seal` encrypts everything with **PBKDF2-HMAC-SHA256 (250,000 iterations) + AES-256-GCM** into `public/vault.enc.json`.
- Only `public/vault.enc.json` (unreadable ciphertext) is uploaded to GitHub and served by GitHub Pages. Decryption happens strictly inside her browser once she enters your secret phrase.

## Personalizing & Sealing Your Vault
1. Edit `private/config.mjs` with her name (`recipientName`), your signature (`senderName`), `startDate` (`YYYY-MM-DD`), and `dedication`.
2. Edit `.env.local` and replace `NOVENE_PASSPHRASE` with a secret phrase only the two of you know (and optionally customize `NOVENE_HINT`).
3. Seal the vault:
   ```bash
   npm run seal
   ```
4. Test locally:
   ```bash
   npm run dev
   ```

## Deploying to Free GitHub Pages
1. Create a new repository on GitHub (e.g. `novene`).
2. Push your project (`private/` and `.env.local` are automatically ignored by `.gitignore`):
   ```bash
   git init
   git add .
   git commit -m "Seal Novene for GitHub Pages"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**, and under **Build and deployment → Source**, choose **GitHub Actions**.
4. Wait ~1 minute for the included workflow (`.github/workflows/deploy.yml`) to finish, then send her your GitHub Pages link and whisper the secret phrase!
