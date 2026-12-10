---
description: Deploy Space Zappers to production via Docker
---

Deploy the application to production via Docker. Follow these steps in order:

## 1. Run Tests
First, run the full test suite to ensure everything passes:
```bash
npm run test
```
If tests fail, stop and fix the issues before proceeding.

## 2. Commit and Push (if needed)
Check for uncommitted changes:
```bash
git status
```
If there are changes, commit them with a descriptive message and push to GitHub.

## 3. Move the Pin
The server builds Space Zappers from a pinned commit (`space-zappers.git#<commit>` in `apps-stack/docker-compose.yml` of BenGWeeks/black-panther). Open a one-line PR there that moves the pin to the `main` commit being deployed (like black-panther#108), and merge it.

## 4. Build and Deploy (on the server black-panther)
The live checkout is `/opt/black-panther`, owned by `services`. Docker needs root: log in as `benadmin` and use sudo. Bring the checkout up to date first. It may hold local commits, so rebase and never reset:
```bash
cd /opt/black-panther && sudo -u services git pull --rebase
cd /opt/black-panther/apps-stack
sudo docker compose build --no-cache space-zappers
sudo docker compose up -d --no-deps --force-recreate space-zappers
```

## 5. Verify Score Service
Check that the score service started successfully:
```bash
docker logs space-zappers --tail 5
```
Should show: "Score service listening on 127.0.0.1:3002" and "Invoices: enabled (21-21 sats)". `docker ps` should report the container as `healthy` within a minute.

If it shows "GAME_NSEC not set" or "LNBITS_URL / LNBITS_INVOICE_KEY not set", the `.env` file in apps-stack is missing those variables for the space-zappers service (score publishing or payments will return 503).

## 6. Verify Deployment
Check both local and production are responding:
```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001
curl -s -o /dev/null -w "%{http_code}" https://spacezappers.com
```
Both should return 200.

## 7. Check GitHub Actions
Remind the user to check GitHub Actions at: https://github.com/NiniMonk05/space-zappers/actions

Report success or any failures encountered during deployment.
