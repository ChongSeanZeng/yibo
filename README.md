# YUAN BO GmbH website

Astro static website for Cloudflare Pages, with English and German routes, a Sanity Studio at `/studio`, a Sanity-managed product gallery, and a Web3Forms contact form.

## Run locally

Requirements: Bun 1.4.4 or later. Node.js and npm are not needed to run the project.

```sh
bun install
bun run dev
```

Run the Astro and TypeScript checks with `bun run check` and `bun run typecheck`; create a production build with `bun run build`.

To enable the embedded Studio and read published Sanity photos, create `.env` from `.env.example` if it does not already exist; otherwise add the missing settings without overwriting existing credentials:

```dotenv
PUBLIC_SANITY_PROJECT_ID=your-project-id
PUBLIC_SANITY_DATASET=production
```

The Studio is available at `http://localhost:4321/studio` after a Sanity project is configured. Sign in with a Sanity account; Studio access is controlled by Sanity, not by a public write token. In Sanity project settings, add `http://localhost:4321` and the production website origin to **API > CORS origins**, with credentials enabled.

The Sanity schema includes:

- **Product photo** — WebP image, English/German title and alt text, category, display order.
- **Product category** — English/German name and description, slug, cover image and display order.
- **Homepage hero** — the MP4 video used as the English and German homepage background.

The website reads published `productPhoto` and `homeHero` documents at build time. Product images and the homepage video are served directly from Sanity's CDN and are not copied into the Cloudflare Pages build. If Sanity is not configured or the hero video is not published, the homepage displays its local poster image.

To upload or replace the homepage video from your computer:

```powershell
bun run sanity:upload-home-hero-video -- "C:\path\to\background.mp4"
```

The uploader stores the video as a Sanity file asset and updates the stable **Homepage hero** document. After upload, you can replace the video directly in **Sanity Studio > Homepage hero** and publish the document; the site updates after the Sanity webhook starts and completes a Cloudflare Pages deployment. Keep the Cloudflare Deploy Hook URL secret.

## Convert and upload product photos

The local uploader accepts `.jpg`, `.jpeg`, `.png`, `.bmp`, `.gif`, `.tif`, `.tiff`, and `.webp` images, including nested folders. It corrects EXIF orientation, converts images to WebP (quality 84), uploads the results to Sanity, and creates product-photo documents in the selected category. Converted files live in a temporary directory and are removed after the upload; product images are never added to `public/` or Git.

1. Install Pillow once for the local Python interpreter: `python -m pip install Pillow`.
2. Add `SANITY_API_WRITE_TOKEN` to your local `.env`. Create a Sanity token with write access for the dataset. Keep it private: do not add it to Git or Cloudflare Pages.
3. Run the uploader with one of the category slugs `sports-fitness`, `outdoor`, `hunting`, or `caravans`:

```powershell
bun run sanity:upload-photos -- "C:\path\to\photos" --category=outdoor
```

The stable content IDs make repeat uploads idempotent: if a converted image already exists, the uploader updates its category and source filename instead of uploading another asset. The four category documents use stable IDs and are created automatically when needed. The 140 migrated photos have also been reviewed and assigned to their categories; the nine caravan-show photos are in Caravans & motorhomes.

To add more images later, place the source files in any local folder and run the same command with the appropriate category. Review new images in Sanity Studio after upload and add meaningful English/German alt text before publishing.

## Contact form

Create a Web3Forms access key and set `PUBLIC_WEB3FORMS_ACCESS_KEY` in `.env` for local testing and in the Cloudflare Pages build environment for production. This key is intentionally used in the browser by Web3Forms; it is not a Sanity token. The form remains disabled until an access key is configured.

The contact page embeds a Google Maps iframe for the Leverkusen office. The privacy notice describes the connection to Google and the information that may be transmitted when the map loads.

## Cloudflare Web Analytics

The footer includes the English and German Cloudflare Web Analytics privacy notice. No Cloudflare analytics token or custom beacon script is required in this project. The homepage's alpine landscape is a locally optimized WebP sourced from Unsplash (photo ID `1470770841072-f978cf4d019e`).

## Cloudflare Pages and Sanity publish webhook

1. Connect this project to Cloudflare Pages.
2. Set the build command to `bun run build` and the output directory to `dist`. Cloudflare Pages detects Bun from `bun.lock`; set the build variable `BUN_VERSION` to `1.4.4` to match the local Bun version.
3. Add `PUBLIC_SANITY_PROJECT_ID`, `PUBLIC_SANITY_DATASET`, and `PUBLIC_WEB3FORMS_ACCESS_KEY` as Cloudflare Pages build variables.
4. Create a Cloudflare Pages **Deploy Hook** for the production branch.
5. In Sanity Manage, create a webhook targeting that Deploy Hook URL. Trigger it on published content changes for `productPhoto`, `productCategory`, and `homeHero`. The Deploy Hook URL is a secret; keep it in Sanity and do not commit it.
6. Add the production origin to Sanity's CORS origins and test publishing a photo before pointing the live domain at Cloudflare Pages.

The frontend is pre-rendered at build time. Publishing a Sanity change triggers a new Cloudflare Pages deployment; a published image appears after that deployment completes, not instantly.

## Before launch

- Confirm the company email address and required German legal disclosures; the old public privacy page contained unrelated template text.
- Review the privacy notice against the final Google Maps, Web3Forms and Cloudflare configuration, including processing locations, retention and the appropriate legal basis.
- Confirm the English/German category descriptions and reviewed image assignments are accurate. The migrated photos do not include product-name metadata.
- Test the Studio login, Sanity publish webhook, form delivery and Cloudflare preview before changing the live domain's DNS.

## Routes

English: `/`, `/products`, `/about-us`, `/contactus`, `/privacy`, `/protection`

German: `/de`, `/de/products`, `/de/about-us`, `/de/contactus`, `/de/privacy`, `/de/protection`, `/de/impressum`
