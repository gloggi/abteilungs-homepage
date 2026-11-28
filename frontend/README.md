# abteilungs-homepages

## Project setup

```
npm install
```

### Compiles and hot-reloads for development

```
npm run serve
```

### Compiles and minifies for production

```
npm run build
```

### Lints and fixes files

```
npm run lint
```

### Customize configuration

See [Configuration Reference](https://cli.vuejs.org/config/).

## E2E-Tests (Playwright)

```bash
npx playwright install chromium   # einmalig
npm run test:e2e                  # alle Tests
npm run test:e2e:ui               # interaktiver UI-Modus
```

- Frontend (`:8080`) und Backend (`:8000`) müssen laufen.
- Beim ersten Lauf öffnet sich ein Browser: dort über MiData einloggen. Der Token wird in `e2e/.auth/user.json` gespeichert und wiederverwendet, bis er abläuft.
- In `api/.env` `API_RATE_LIMIT=1000` setzen, sonst greift das Rate-Limit (60/min) und das Dashboard leitet auf den Login um.
- Tests: `e2e/public/` (ohne Login), `e2e/dashboard/` (mit Login), `e2e/settings/` (verändert die Einstellungen und stellt sie nach jedem Test wieder her; läuft deshalb nacheinander und erst nach den anderen Projekten).
- Nur die Settings-Tests: `npx playwright test --project=settings --no-deps`
