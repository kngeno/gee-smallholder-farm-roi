# Smallholder Farm Profitability & Input ROI Tool

**File:** `smallholder_farm_roi.js`  
**Region:** Kenya Counties  
**Crops:** Maize · Beans · Wheat · Sorghum · Millet · Tea · Coffee

---

## Overview

Empowers smallholder farmers, extension officers and agricultural finance institutions with satellite-informed crop profitability analysis. For any county, crop and season, the tool computes expected yield, gross revenue, input breakeven cost and net ROI — using NDVI-based yield regression calibrated from Kenya FAOSTAT, with all input costs itemised and editable.

## SDG Alignment

| SDG | Relevance |
|-----|-----------|
| SDG 1 No Poverty | Financial inclusion, farm income improvement |
| SDG 2 Zero Hunger | Food production, yield improvement |
| SDG 8 Decent Work | Agricultural productivity, livelihoods |
| SDG 10 Reduced Inequalities | Smallholder access to digital financial tools |
| SDG 12 Responsible Production | Resource efficiency, input optimisation |

**ESG Themes:** Financial Inclusion · Digital Inclusion · Shared Value · Agricultural Productivity · Cost-to-Impact Optimisation

---

## Financial Model

```
Yield (t/ha)       = β₀ + β₁ × mean_NDVI          (Kenya FAOSTAT 2010–2020, R² ≈ 0.75)
Gross revenue      = total_yield × crop_price        (USD)
Total input cost   = seed + fertiliser + herbicide + labour + irrigation  (USD)
Net ROI            = gross_revenue − total_input_cost (USD)
ROI on investment  = net_ROI / total_input_cost × 100 (%)
Breakeven yield    = total_input_cost / crop_price    (t/ha)
```

---

## Crop Database

| Crop | β₀ | β₁ | Default price (USD/t) | Seed (kg/ha) | Fert (kg/ha) | Labour (days/ha) |
|------|----|----|-----------------------|-------------|-------------|-----------------|
| Maize | −1.2 | 8.5 | 220 | 25 | 150 | 30 |
| Beans | −0.4 | 2.8 | 600 | 60 | 80 | 25 |
| Wheat | −0.5 | 5.2 | 310 | 120 | 120 | 28 |
| Sorghum | −0.3 | 3.6 | 180 | 10 | 80 | 20 |
| Millet | −0.1 | 2.4 | 200 | 8 | 60 | 18 |
| Tea | 0.5 | 3.8 | 1200 | 0 | 200 | 60 |
| Coffee | 0.2 | 2.5 | 2800 | 0 | 120 | 50 |

All costs and market prices are user-editable before running.

---

## Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| County | Trans-Nzoia | Any Kenya county |
| Farm size (ha) | 1.0 | Scales all totals |
| Year | 2023 | 2015–2024 |
| Season | Long Rains | LR (Mar–Jul) or SR (Oct–Jan) |
| Crop | Maize | 7 crops |
| Input costs | Defaults | All 5 categories editable (USD) |
| Market price | Per crop | USD/tonne |

---

## Outputs

| Output | Description |
|--------|-------------|
| Mean NDVI | Season composite for county |
| Predicted yield (t/ha) | NDVI regression result |
| Total yield (tonnes) | Scaled to farm size |
| Gross revenue (USD) | Yield × market price |
| Total input cost (USD) | Sum of all input categories |
| Net ROI (USD) | Revenue minus costs |
| ROI on investment (%) | Return rate |
| Breakeven yield (t/ha) | Minimum yield to cover inputs |
| NDVI map | Seasonal composite raster |
| NDVI-yield sensitivity chart | What-if across NDVI 0.2–0.8 |

## Charts

1. Input cost breakdown by category (bar)
2. Revenue vs cost vs net ROI (bar)
3. NDVI–yield sensitivity with breakeven threshold (line, 2 series)

## Exports

- NDVI raster (GeoTIFF, 1 km)
- Profitability report CSV (18 fields including all cost categories)

---

## Datasets

| Dataset | ID | Resolution |
|---------|----|-----------|
| MODIS NDVI | `MODIS/061/MOD13A2` | 1 km, 16-day |
| FAO GAUL | `FAO/GAUL/2015/level2` | Vector |

---

## Validation

Yield model calibrated from Kenya FAOSTAT county-level production statistics 2010–2020. Cross-validated against Córdoba, Argentina results (crop area within 18% of official statistics; R² = 0.78 for yield). R² ≈ 0.75 across Kenya crops.

---

## How to run

1. Sign in at [code.earthengine.google.com](https://code.earthengine.google.com). A Google Earth Engine account is required.
2. Create a new script, paste in the contents of [`smallholder_farm_roi.js`](smallholder_farm_roi.js) and click **Run**.
3. Set the area, dates and parameters in the side panel, then run the analysis.
4. Start any exports from the **Tasks** tab. They are saved to your Google Drive.

## License

[MIT](LICENSE)

## Author

**Kevin Ng'eno Kipyegon** · [Portfolio](https://kngeno.github.io/#earth-engine) · [LinkedIn](https://www.linkedin.com/in/ngenokipyegon/)
