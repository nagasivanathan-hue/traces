# Official Brand & Accreditation Assets (`/public/brand/`)

The SVG files currently in this directory are **clearly marked placeholders** only.
Per project guidelines, official institutional logos and accreditation seals are **never redrawn** in code.

## Files the Owner Must Supply

Replace or supply the matching `.png` or `.svg` files below (components accept either `.svg` or `.png` via `src/config/site.ts`):

| Asset ID | Expected Filename (SVG or PNG) | Description |
| :--- | :--- | :--- |
| `tce-logo` | `tce-logo.png` or `tce-logo.svg` | Thiagarajar College of Engineering official emblem |
| `shristhi-logo` | `shristhi-logo.png` or `shristhi-logo.svg` | Shristhi Cultural Association emblem |
| `nirf` | `nirf.png` or `nirf.svg` | NIRF 2025 official logo |
| `the` | `the.png` or `the.svg` | Times Higher Education World University Rankings 2026 logo |
| `qs` | `qs.png` or `qs.svg` | QS World University Rankings Asia 2026 logo |
| `naac` | `naac.png` or `naac.svg` | NAAC A++ (3.56/4.00) seal |
| `qcfi` | `qcfi.png` or `qcfi.svg` | QCFI Education Sector Award emblem |
| `nba` | `nba.png` or `nba.svg` | NBA (National Board of Accreditation) logo |
| `5s` | `5s.png` or `5s.svg` | 5S Platinum certification seal |
| `iic` | `iic.png` or `iic.svg` | Institution's Innovation Council (MoE's Innovation Cell) logo |

> Note: Accreditation badges also remain hidden in production until their `verified` flag in `src/config/site.ts` is set to `true` by the owner.
