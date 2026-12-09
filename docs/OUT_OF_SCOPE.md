# Out-of-Scope Issues Observed During Color Theme Audit

Per Scope Guard, only color tokens, theme mappings, color-accessibility fixes, and color/metadata assets are modified in `theme/traces-palette`. Non-color findings spotted during inspection are recorded below without modifying application behavior:

1. **`http://localhost:3000` Fallback URLs in Centralized Config**  
   - **Location**: [src/config/site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts#L74-L80)  
   - **Observation**: `siteConfig.urls.site` and `siteConfig.urls.rulebook` fall back to `"http://localhost:3000"` when `NEXT_PUBLIC_SITE_URL` is unset at build/runtime. Left untouched in this color-only pass.

2. **Placeholder Institutional & Accreditation SVGs**  
   - **Location**: [public/brand/tce-logo.svg](file:///c:/Users/ELCOT/Downloads/traces%20web/public/brand/tce-logo.svg), [public/brand/shristhi-logo.svg](file:///c:/Users/ELCOT/Downloads/traces%20web/public/brand/shristhi-logo.svg), and accreditation badges (`5s.svg`, `iic.svg`, `naac.svg`, `nba.svg`, `nirf.svg`, `qcfi.svg`, `qs.svg`, `the.svg`).  
   - **Observation**: Placeholder SVGs display dashed frames with `"PLACEHOLDER"` subtext awaiting verified official vector/image assets from organisers. Preserved untouched per Scope Guard ("Do NOT recolor: official logos, accreditation badges").

3. **LCP Hero Logo Eager Loading Hint**  
   - **Location**: Playwright Next.js dev server log (`Image with src "/brand/traces-logo.png" was detected as the Largest Contentful Paint (LCP). Please add the loading="eager" property`).  
   - **Observation**: `TracesWordmark` passes `priority={priority}`, and Next.js 16 dev warnings suggest explicit `loading="eager"` where `priority` is used. Left untouched because layout/image loading attributes are outside color theming.

4. **Prompt Features Not Present in Codebase**  
   - **Observation**: References in the theme specification to a cursor canvas trail and a "My Trace card generator" do not correspond to existing components in `src/`; only the `DigitalPassCard` canvas PNG exporter and `ScheduleClient` `pdf-lib` PDF exporter exist.

5. **WhatsApp Contact Switch Remains Disabled**  
   - **Location**: [src/config/site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts#L97-L101)  
   - **Observation**: `contact.whatsapp.enabled` remains `false` awaiting organizer confirmation; no link/contact logic was modified.
