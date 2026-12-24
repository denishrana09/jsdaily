# Putting JSDaily online

The site runs on Cloudflare Workers, like QueryDrill does. Cloudflare reads the code from GitHub, builds it and serves the `dist` folder. After the first time, every push to `main` goes live by itself.

Do the parts in order. The domain comes before the first deploy because `wrangler.toml` connects the site to `jsdaily.org`, and that fails until Cloudflare manages the domain.

All of this fits in Cloudflare's free plan. Steps checked against Cloudflare's and GitLab's docs on 19 December 2026. The code moved from GitLab to GitHub on 20 December 2026. Button names may have moved a little since.

## Part 1: Move the domain to Cloudflare

On 19 December 2026 the domain used BigRock's nameservers, `jsdaily.org` had no address at all, and `www` had one old record. So nothing that works today will break.

1. Log in to BigRock. If DNSSEC is on for `jsdaily.org`, turn it off.
2. Log in to the [Cloudflare dashboard](https://dash.cloudflare.com). Go to **Domains** and choose **Onboard a domain**.
3. Type `jsdaily.org`, continue, and pick the **Free** plan.
4. Cloudflare lists the DNS records it found. Delete every `A`, `AAAA` or `CNAME` record for `jsdaily.org` and for `www`. If you use email on this domain, keep its `MX` and `TXT` records.
5. Cloudflare shows two nameservers. In BigRock, replace all the old nameservers with those two. Copy them exactly.
6. Wait. It can take up to 24 hours, and Cloudflare sends an email when it's done.

**Check it worked:** the domain says **Active** on Cloudflare's **Domains** page, and this shows the two Cloudflare names:

```bash
nslookup -type=ns jsdaily.org 1.1.1.1
```

## Part 2: The first deploy

1. Put the new site on `main` and push it:

   ```bash
   git switch main
   git merge --ff-only jsdaily-v1
   git push origin main
   ```

2. In Cloudflare, go to **Workers & Pages** and choose **Create application**, then **GitHub**. Log in to GitHub if asked, and pick the `jsdaily` repository.
3. Fill in:

   | Setting | Value |
   | --- | --- |
   | Name | `jsdaily-org` (must be exactly this, the same as in `wrangler.toml`) |
   | Production branch | `main` |
   | Build command | `git fetch --unshallow \|\| true; npm run build` (the first part gets the dates for the sitemap) |
   | Deploy command | `npx wrangler deploy` (already filled in) |

4. Choose **Save and Deploy** and wait for the build to finish.

**Check it worked:**

- The build is green. If not, open the Worker, then **Deployments** and **View Build History**, and read the log. An error about a record that already exists means step 4 of part 1 was missed.
- The Worker's **Settings** > **Domains & Routes** lists `jsdaily.org`.
- <https://jsdaily.org> shows bug 1. A new certificate can take a few minutes.
- <https://jsdaily.org/bugs/12/> leads to `/bugs/12-cold-store-check/`, and <https://jsdaily.org/nope> says "undefined is not a page".

## Part 3: HTTPS, and no hidden analytics

1. In Cloudflare, open `jsdaily.org`, then **SSL/TLS** > **Edge Certificates**. Turn on **Always Use HTTPS**.
2. Cloudflare adds its own visitor counter (Web Analytics, also called RUM) to free sites without asking. The About page names only Umami, so it must be off. `jsdaily.org` may not be listed under **Web Analytics**, so use a rule: open `jsdaily.org` > **Rules**, create a **Configuration Rule** for all incoming requests, add **Disable Real User Monitoring (RUM)**, and deploy it.

**Check it worked:** <http://jsdaily.org> jumps to `https://`. On the site, right-click, choose **View page source** and search for `cloudflareinsights`. It shouldn't be there. Check in a real browser: Cloudflare leaves it out for `curl`.

## Part 4: Send www to the main address

1. Open `jsdaily.org` in Cloudflare, then **DNS** > **Records**, and choose **Add record**:

   | Field | Value |
   | --- | --- |
   | Type | `A` |
   | Name | `www` |
   | IPv4 address | `192.0.2.1` (a placeholder, no visitor ever gets there) |
   | Proxy status | **Proxied** (orange cloud) |

2. Go to **Rules** > **Overview**, choose **Create rule** > **Redirect Rule**, and pick the template **Redirect from WWW to root**.
3. Make sure it says this, then choose **Deploy**:

   | Field | Value |
   | --- | --- |
   | Request URL (wildcard pattern) | `https://www.*` |
   | Target URL | `https://${1}` |
   | Status code | `301` |
   | Preserve query string | on |

**Check it worked:** this answers `301` with `location: https://jsdaily.org/bugs/12/`. In the first hours it can fail while the certificate is being made.

```bash
curl.exe -I https://www.jsdaily.org/bugs/12/
```

## Part 5: Switch off GitLab Pages

Do this when parts 2 to 4 work. The code is on GitHub now, but the old GitLab project can still serve its old website.

1. In the old GitLab project (`jsdaily-landing-page`), go to **Deploy** > **Pages**.
2. If `jsdaily.org` or `www.jsdaily.org` is listed as a domain, remove it.
3. Note the `gitlab.io` address, then open each deployment under **Deployments** and choose **Delete**.
4. Don't push to the `gitlab-production` branch on GitLab again: its `.gitlab-ci.yml` would publish the old page once more. You can delete that branch when you no longer need it.

**Check it worked:** the `gitlab.io` address shows a 404 page, and <https://jsdaily.org> still works.

## Part 6: Turn on analytics (when you want)

1. Make an account at [Umami Cloud](https://cloud.umami.is). The Hobby plan is free.
2. Go to **Websites** > **Add website**. Use the name `JSDaily` and the domain `jsdaily.org`.
3. Choose **Edit** on it. In the tracking code, copy the value of `data-website-id`.
4. Paste it between the quotes of `UMAMI_WEBSITE_ID` in `src/lib/track.js`. The About page changes its privacy text by itself.
5. Run `npm run verify`, commit, and push to `main`.

**Check it worked:** open <https://jsdaily.org> and finish a bug. Within a minute, Umami shows the page view, and `puzzle_finished` under **Events**, with your own country.

Umami's script and events go through `jsdaily.org/jsd/`, so blockers that list Umami's own addresses, and Firefox's tracking protection, don't stop them. `worker/index.js` does this. If you turn analytics off, it does nothing.

## Who is visiting?

### In Umami

Umami never sees programs that don't run JavaScript, such as `curl` and most scanners, and it drops bots that give their name, such as Googlebot. What is left falls into four groups:

| Group | How to see it |
| --- | --- |
| Programs driving a browser | Tag is `automated` |
| Opened a page and did nothing: a quick look, or a bot in disguise | Tag is `browser`, without the event `visitor_active` |
| People | Event `visitor_active`: moved the mouse, touched, scrolled or pressed a key |
| Players | Event `bug_started`, then `puzzle_finished` |

Set these up once:

1. **Segments** > **Add segment**: name it `Not automated`, with the filter **Tag** is `browser`.
2. **Cohorts** > **Add cohort**: name it `People`, for those who triggered the event `visitor_active`.
3. Add another cohort, `Players`, for the event `bug_started`.

To use one, choose **Filter** on the overview and pick it there. For where people come from, look at **Referrers** with `People` on. Links you post yourself can carry a label, such as `https://jsdaily.org/?utm_source=linkedin`.

To leave yourself out, open the site, press F12, and run this in the **Console**. Do it in each browser you use:

```js
localStorage.setItem('umami.disabled', 1)
```

The free plan stops counting at 100,000 events a month. A page view is one, an event is one, and so is each detail sent with it. One visitor who plays one bug uses about 8.

### In Cloudflare

Cloudflare counts every request, so most of what it shows is bots. Its "unique visitors" are IP addresses, not people. The free plan has no bot score, but one path gives browsers away: the game loads `/data/<number>.json`, and only with JavaScript.

1. Open `jsdaily.org` > **Security** > **Analytics**.
2. Add the filter **Path** starts with `/data/`.
3. Exclude user agents that contain `bot`, because Googlebot runs JavaScript too.

What is left is close to the number of people who opened a bug. For the bots, drop the filter and look at the top user agents and paths. For AI crawlers, open **AI Crawl Control**.

## Later

- **New version:** push to `main`. Run `npm run verify` first, because Cloudflare only builds and doesn't run the tests.
- **Something broke:** open the Worker, then **Deployments**, choose the three dots next to the last good version, and **Rollback**.
