# Kontaktni API Black Raven

**Produkcije ne preklopi, dokler /ready na novem naslovu ne vrne HTTP 200 in `{"ready":true}`.**
Spletna stran ostane na GitHub Pages; DNS in pošta ostaneta pri GoDaddyju. Uporabi račun Cloudflare, ki je pod nadzorom Black Raven. Pages in njegov ciljni Worker morata biti v istem računu. Ne shranjuj poštnega gesla v GitHub, Pages ali terminalski ukaz; vnesi ga kot Cloudflare Secret neposredno pri Workerju.

1. V računu Black Raven pripravi Worker `blackraven-contact` iz mape `worker` (isti zaščitni nastavitvi CONTACT_PER_IP in CONTACT_GLOBAL). V njegovi produkcijski konfiguraciji nastavi `SMTP_USER` na `info@blackraven.solutions` in `SMTP_PASS` kot Secret z veljavnim geslom za ta nabiralnik. Obstoječega Workerja v drugem računu ne spreminjaj.
2. V istem računu pripravi ločen projekt Cloudflare Pages `blackraven-contact-api`. Nastavitve so v `contact-gateway/wrangler.jsonc`; `CONTACT_WORKER` je notranja Service binding na Worker `blackraven-contact`, ne javni URL. Uporabi mapo `contact-gateway` kot koren, brez ukaza za build, z izhodno mapo `static`. Za pripravo pred združitvijo je možen ločen Direct Upload prek Wranglerja iz te mape, ko je projekt že ustvarjen: `npx wrangler pages deploy static --project-name blackraven-contact-api`. To je namestitveni ukaz, ne diagnostični ukaz.
3. Na projektu Pages najprej dodaj **Custom domains → Set up a custom domain → kontakt-api.blackraven.solutions**. Nato v GoDaddy DNS dodaj samo CNAME **kontakt-api** na dejanski naslov tega projekta `*.pages.dev`, ki ga pokaže Cloudflare. Ne spreminjaj nameserverjev, zapisov glavne strani ali zapisov MX.
4. Preveri HTTPS, `/health`, predpoletni OPTIONS na `/contact` za Origin `https://blackraven.solutions` in nato `/ready` z istim Origin. Preizkus pripravljenosti ne pošlje pošte. Šele nato preklopi obrazec z združitvijo PR-ja. Ločeno odobren test pošte mora potrditi prihod v nabiralnik. Novi Worker lahko prek Service binding deluje brez javnega workers.dev naslova. Ko je nova povezava preverjena, pri novem Workerju izklopi workers.dev in preview URL-je. Pred izklopom starega naslova preveri, da ga ne uporablja več javna stran ali drug odobren odjemalec.

```powershell
curl.exe -i -H "Origin: https://blackraven.solutions" "https://kontakt-api.blackraven.solutions/ready"
```
