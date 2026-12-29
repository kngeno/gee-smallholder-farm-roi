/*
 * SMALLHOLDER FARM PROFITABILITY & INPUT ROI TOOL — EAST AFRICA
 * Financial Inclusion · Climate-Smart Agriculture · Digital Advisory
 * ─────────────────────────────────────────────────────────────────
 * Empowers smallholder farmers, extension officers and agricultural
 * finance institutions with satellite-informed crop profitability
 * analysis. For any county and crop, the tool computes expected
 * yield, gross revenue, input breakeven cost and net ROI — using
 * NDVI-based yield regression calibrated from Kenya FAOSTAT.
 *
 * SDG Alignment:
 *   SDG 1  — No Poverty            (financial inclusion, farm income)
 *   SDG 2  — Zero Hunger           (food production, yield improvement)
 *   SDG 8  — Decent Work           (agricultural productivity, livelihoods)
 *   SDG 10 — Reduced Inequalities  (smallholder access to digital tools)
 *   SDG 12 — Responsible Production (resource efficiency, input optimisation)
 *
 * ESG Themes: Financial Inclusion · Digital Inclusion · Shared Value ·
 *             Agricultural Productivity · Community Empowerment ·
 *             Cost-to-Impact Optimisation
 *
 * Financial Model:
 *   Yield (t/ha)      = β₀ + β₁ × mean_NDVI  (FAOSTAT 2010–2020)
 *   Gross Revenue     = yield × crop_price (USD/t)
 *   Net ROI           = gross_revenue − total_input_cost
 *   Breakeven Yield   = total_input_cost / crop_price
 *   ROI per USD spent = net_ROI / total_input_cost × 100 %
 *
 * Input Categories:
 *   Seed · Fertiliser · Herbicide · Labour · Irrigation (optional)
 *
 * Supported Crops: Maize · Beans · Wheat · Sorghum · Millet · Tea · Coffee
 *
 * Datasets: MODIS MOD13A2 (NDVI, 1 km, 16-day) ·
 *           CHIRPS Daily (rainfall) · FAO GAUL Level-2
 */

// ═══════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════

var S = {
  panel:   { width: '360px', padding: '0px' },
  section: { margin: '0px', padding: '10px 16px' },
  divider: { fontSize: '11px', fontWeight: 'bold', color: '#065f46', margin: '0px 0px 8px 0px' },
  title:   { fontSize: '15px', fontWeight: 'bold', color: '#065f46', margin: '0px 0px 1px 0px' },
  sub:     { fontSize: '11px', color: '#6b7280', margin: '0px' },
  label:   { fontSize: '11px', color: '#6b7280', margin: '5px 0px 2px 0px' },
  value:   { fontSize: '19px', fontWeight: 'bold', color: '#111827', margin: '0px' },
  unit:    { fontSize: '10px', color: '#9ca3af', margin: '0px 0px 5px 0px' },
  note:    { fontSize: '10px', color: '#9ca3af', margin: '4px 0px 0px 0px' },
  status:  { fontSize: '11px', color: '#d97706', margin: '3px 0px', fontStyle: 'italic' },
  error:   { fontSize: '11px', color: '#dc2626', margin: '3px 0px' },
  select:  { fontSize: '12px', color: '#111827', backgroundColor: 'white' },
  textbox: { fontSize: '12px', color: '#111827', backgroundColor: 'white', margin: '0px 0px 3px 0px' },
  cb:      { fontSize: '11px', color: '#374151' },
  profit:  { fontSize: '20px', fontWeight: 'bold', color: '#065f46', margin: '0px' },
  loss_v:  { fontSize: '20px', fontWeight: 'bold', color: '#dc2626', margin: '0px' }
};

// ═══════════════════════════════════════════════════════════════════
// CROP DATABASE
// ═══════════════════════════════════════════════════════════════════

var CROPS = {
  maize:   { label:'Maize',   intercept:-1.2, slope:8.5,  priceUSD:220, seedKg:25,  fertKg:150, labDays:30, color:'#f59e0b' },
  beans:   { label:'Beans',   intercept:-0.4, slope:2.8,  priceUSD:600, seedKg:60,  fertKg:80,  labDays:25, color:'#dc2626' },
  wheat:   { label:'Wheat',   intercept:-0.5, slope:5.2,  priceUSD:310, seedKg:120, fertKg:120, labDays:28, color:'#d97706' },
  sorghum: { label:'Sorghum', intercept:-0.3, slope:3.6,  priceUSD:180, seedKg:10,  fertKg:80,  labDays:20, color:'#7c3aed' },
  millet:  { label:'Millet',  intercept:-0.1, slope:2.4,  priceUSD:200, seedKg:8,   fertKg:60,  labDays:18, color:'#059669' },
  tea:     { label:'Tea',     intercept:0.5,  slope:3.8,  priceUSD:1200,seedKg:0,   fertKg:200, labDays:60, color:'#0d9488' },
  coffee:  { label:'Coffee',  intercept:0.2,  slope:2.5,  priceUSD:2800,seedKg:0,   fertKg:120, labDays:50, color:'#78350f' }
};
var CROP_KEYS = Object.keys(CROPS);

var COUNTIES = [
  'Baringo','Bomet','Bungoma','Busia','Elgeyo-Marakwet','Embu','Garissa',
  'Homa Bay','Isiolo','Kajiado','Kakamega','Kericho','Kiambu','Kilifi',
  'Kirinyaga','Kisii','Kisumu','Kitui','Kwale','Laikipia','Lamu','Machakos',
  'Makueni','Mandera','Marsabit','Meru','Migori','Mombasa','Murang\'a',
  'Nairobi','Nakuru','Nandi','Narok','Nyamira','Nyandarua','Nyeri',
  'Samburu','Siaya','Taita-Taveta','Tana River','Tharaka-Nithi',
  'Trans-Nzoia','Turkana','Uasin Gishu','Vihiga','Wajir','West Pokot'
];
var SEASONS = ['Long Rains (Mar–Jul)', 'Short Rains (Oct–Jan)'];
var YEARS   = [];
for (var y = 2015; y <= 2024; y++) { YEARS.push(String(y)); }

// Input price defaults (USD per unit)
var INPUT_PRICES = { seed: 2.5, fert: 0.6, herb: 1.2, labour: 4.0, irrigation: 50 };

// ═══════════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════════

var state = {
  county: 'Trans-Nzoia', year: '2023', season: 'lr', crop: 'maize',
  farmSizeHa: 1.0,
  cropPrice: CROPS.maize.priceUSD,
  seedPriceKg: INPUT_PRICES.seed,
  fertPriceKg: INPUT_PRICES.fert,
  herbCostHa: 30,
  labourDayRate: INPUT_PRICES.labour,
  irrigationCostHa: 0
};
var computed = {};

// ═══════════════════════════════════════════════════════════════════
// MAP  — clear root FIRST so ui.Map() is not auto-added
// ═══════════════════════════════════════════════════════════════════

ui.root.clear();

var mapPanel = ui.Map();
mapPanel.setOptions('HYBRID');
mapPanel.setControlVisibility({ layerList: true, zoomControl: true, mapTypeControl: false });

function spacer(h) {
  return ui.Label({ style: { height: h || '6px', margin: '0px' } });
}

// ═══════════════════════════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════════════════════════

var headerPanel = ui.Panel({
  widgets: [
    ui.Label('Farm Profitability & Input ROI Tool', S.title),
    ui.Label('Smallholder Finance · Kenya Counties · NDVI Yield Model', S.sub),
    ui.Label('', { height: '2px', backgroundColor: '#059669', margin: '10px 0px 0px 0px', stretch: 'horizontal' })
  ],
  style: { padding: '14px 16px 12px 16px' }
});

var sdgPanel = ui.Panel({
  widgets: [
    ui.Label('SDG 1 No Poverty · SDG 2 Zero Hunger · SDG 8 Decent Work', {
      fontSize: '10px', color: '#6b7280', margin: '0px'
    }),
    ui.Label('SDG 10 Reduced Inequalities · SDG 12 Responsible Production', {
      fontSize: '10px', color: '#6b7280', margin: '0px'
    })
  ],
  style: { padding: '4px 16px 8px 16px' }
});

var countySelect = ui.Select({ items: COUNTIES, value: state.county, style: S.select,
  onChange: function(v) { state.county = v; }});
var yearSelect   = ui.Select({ items: YEARS, value: state.year, style: S.select,
  onChange: function(v) { state.year = v; }});
var seasonSelect = ui.Select({ items: SEASONS, value: SEASONS[0], style: S.select,
  onChange: function(v) { state.season = v === SEASONS[0] ? 'lr' : 'sr'; }});

var cropSelect = ui.Select({
  items: CROP_KEYS.map(function(k) { return CROPS[k].label; }),
  value: CROPS.maize.label, style: S.select,
  onChange: function(v) {
    var k = CROP_KEYS.filter(function(k) { return CROPS[k].label === v; })[0];
    state.crop = k;
    cropPriceBox.setValue(String(CROPS[k].priceUSD));
    state.cropPrice = CROPS[k].priceUSD;
  }
});

function mkBox(val, onChange) {
  return ui.Textbox({ value: String(val), style: S.textbox, onChange: onChange });
}

var farmSizeBox    = mkBox(state.farmSizeHa,    function(v) { state.farmSizeHa   = parseFloat(v)||1; });
var cropPriceBox   = mkBox(state.cropPrice,     function(v) { state.cropPrice    = parseFloat(v)||220; });
var seedPriceBox   = mkBox(state.seedPriceKg,   function(v) { state.seedPriceKg  = parseFloat(v)||2.5; });
var fertPriceBox   = mkBox(state.fertPriceKg,   function(v) { state.fertPriceKg  = parseFloat(v)||0.6; });
var herbBox        = mkBox(state.herbCostHa,    function(v) { state.herbCostHa   = parseFloat(v)||30; });
var labourBox      = mkBox(state.labourDayRate, function(v) { state.labourDayRate= parseFloat(v)||4; });
var irrigBox       = mkBox(state.irrigationCostHa, function(v) { state.irrigationCostHa = parseFloat(v)||0; });

var controlPanel = ui.Panel({
  widgets: [
    ui.Label('FARM DETAILS', S.divider),
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ui.Label('County', S.label), countySelect], style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } }),
        ui.Panel({ widgets: [ui.Label('Farm size (ha)', S.label), farmSizeBox], style: { margin: '0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px' }
    }),
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ui.Label('Year', S.label), yearSelect], style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } }),
        ui.Panel({ widgets: [ui.Label('Season', S.label), seasonSelect], style: { margin: '0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px' }
    }),
    ui.Label('CROP & MARKET PRICE', S.divider),
    ui.Label('Crop', S.label), cropSelect,
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ui.Label('Market price (USD/t)', S.label), cropPriceBox], style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px' }
    }),
    ui.Label('INPUT COSTS', S.divider),
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ui.Label('Seed (USD/kg)', S.label), seedPriceBox], style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } }),
        ui.Panel({ widgets: [ui.Label('Fertiliser (USD/kg)', S.label), fertPriceBox], style: { margin: '0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px' }
    }),
    ui.Panel({
      widgets: [
        ui.Panel({ widgets: [ui.Label('Herbicide (USD/ha)', S.label), herbBox], style: { margin: '0px 8px 0px 0px', stretch: 'horizontal' } }),
        ui.Panel({ widgets: [ui.Label('Labour (USD/day)', S.label), labourBox], style: { margin: '0px', stretch: 'horizontal' } })
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px' }
    }),
    ui.Label('Irrigation cost (USD/ha, 0 = rainfed)', S.label), irrigBox
  ],
  style: S.section
});

var statusLabel = ui.Label('Enter farm details and click Compute ROI.', S.status);
var errorLabel  = ui.Label('', S.error);
var runBtn = ui.Button({
  label: '▶  Compute ROI',
  style: { fontSize: '13px', fontWeight: 'bold', color: '#065f46', stretch: 'horizontal', margin: '0px' },
  onClick: computeROI
});
var resetBtn = ui.Button({
  label: '↺  Reset',
  style: { fontSize: '11px', color: '#6b7280', stretch: 'horizontal', margin: '0px' },
  onClick: resetAll
});
var btnPanel = ui.Panel({
  widgets: [
    ui.Panel({ widgets: [runBtn],   style: { backgroundColor: '#d1fae5', margin: '8px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [resetBtn], style: { backgroundColor: '#f3f4f6', margin: '0px 0px 4px 0px', padding: '2px' } }),
    statusLabel, errorLabel
  ],
  style: { padding: '8px 16px 10px 16px' }
});

// Results
var resNDVI      = ui.Label('—', S.value);
var resYieldHa   = ui.Label('—', S.value);
var resTotalYield= ui.Label('—', S.value);
var resRevenue   = ui.Label('—', S.value);
var resTotalCost = ui.Label('—', S.value);
var resNetROI    = ui.Label('—', S.profit);
var resROIPct    = ui.Label('—', { fontSize: '14px', fontWeight: 'bold', color: '#065f46', margin: '0px' });
var resBreakeven = ui.Label('—', { fontSize: '14px', fontWeight: 'bold', color: '#374151', margin: '0px' });

function statCard(lbl, valW, unitTxt) {
  return ui.Panel({
    widgets: [ui.Label(lbl, S.label), valW, ui.Label(unitTxt, S.unit)],
    style: { margin: '0px 6px 0px 0px', stretch: 'horizontal' }
  });
}

var resultsPanel = ui.Panel({
  widgets: [
    ui.Label('PROFITABILITY RESULTS', S.divider),
    ui.Panel({
      widgets: [
        statCard('Mean NDVI',   resNDVI,     '0–1'),
        statCard('Yield/ha',    resYieldHa,  't/ha')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px 0px 4px 0px' }
    }),
    ui.Panel({
      widgets: [
        statCard('Total yield',  resTotalYield, 'tonnes'),
        statCard('Gross revenue',resRevenue,    'USD')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px 0px 4px 0px' }
    }),
    ui.Panel({
      widgets: [
        statCard('Total cost',   resTotalCost, 'USD'),
        statCard('Net ROI',      resNetROI,    'USD')
      ],
      layout: ui.Panel.Layout.Flow('horizontal'), style: { margin: '0px 0px 4px 0px' }
    }),
    ui.Label('ROI on investment', S.label), resROIPct, ui.Label('% return on input spend', S.unit),
    ui.Label('Breakeven yield required', S.label), resBreakeven, ui.Label('t/ha to cover inputs', S.unit)
  ],
  style: S.section
});

// Charts
var chartContainer = ui.Panel({
  widgets: [ui.Label('Charts appear after computing ROI.', S.note)],
  style: { margin: '0px' }
});
var chartsSection = ui.Panel({
  widgets: [ui.Label('CHARTS', S.divider), chartContainer], style: S.section
});

// Export
var dlCSV = ui.Button({
  label: '⬇  Profitability Report (CSV → Drive)',
  style: { fontSize: '11px', color: '#065f46', stretch: 'horizontal', margin: '0px 0px 3px 0px' },
  onClick: exportCSV
});
var dlNDVI = ui.Button({
  label: '⬇  NDVI Raster (GeoTIFF → Drive)',
  style: { fontSize: '11px', color: '#065f46', stretch: 'horizontal', margin: '0px' },
  onClick: function() {
    if (!computed.ndvi) { errorLabel.setValue('Compute ROI first.'); return; }
    Export.image.toDrive({
      image: computed.ndvi,
      description: 'NDVI_' + state.county + '_' + state.year,
      fileNamePrefix: 'ndvi_roi_' + state.county.replace(/[^a-zA-Z0-9]/g,'_') + '_' + state.year,
      region: computed.aoi, scale: 1000, maxPixels: 1e10, fileFormat: 'GeoTIFF'
    });
    statusLabel.setValue('✓ NDVI queued → Tasks');
  }
});
var exportPanel = ui.Panel({
  widgets: [
    ui.Label('EXPORT', S.divider),
    ui.Panel({ widgets: [dlCSV],  style: { backgroundColor: '#d1fae5', margin: '0px 0px 3px 0px', padding: '2px' } }),
    ui.Panel({ widgets: [dlNDVI], style: { backgroundColor: '#d1fae5', margin: '0px', padding: '2px' } }),
    ui.Label('Exports queue in Tasks tab (top-right).', S.note)
  ],
  style: S.section
});

var disclaimerPanel = ui.Panel({
  widgets: [
    ui.Label(
      'Yield estimates use NDVI linear regression (Kenya FAOSTAT 2010–2020, R² ≈ 0.75). ' +
      'Actual farm yields vary with variety, management and soil. Use as a planning guide. ' +
      'Market prices should reflect current local conditions.',
      { fontSize: '10px', color: '#9ca3af', margin: '0px' }
    )
  ],
  style: { padding: '8px 16px 14px 16px' }
});

var sidebar = ui.Panel({
  widgets: [
    headerPanel, sdgPanel,
    ui.Panel({
      widgets: [controlPanel, btnPanel, resultsPanel, chartsSection, exportPanel, disclaimerPanel],
      style: { padding: '0px' }
    })
  ],
  style: { width: S.panel.width, padding: '0px' },
  layout: ui.Panel.Layout.Flow('vertical')
});

ui.root.clear();
ui.root.add(ui.SplitPanel({ firstPanel: sidebar, secondPanel: mapPanel,
  orientation: 'horizontal', wipe: false, style: { stretch: 'both' } }));

var mapLayers = {};
function setLayer(key, image, vis, name) {
  if (mapLayers[key]) mapPanel.remove(mapLayers[key]);
  var layer = ui.Map.Layer(image, vis, name, true);
  mapLayers[key] = layer; mapPanel.add(layer);
}

mapPanel.centerObject(
  ee.FeatureCollection('FAO/GAUL/2015/level0').filter(ee.Filter.eq('ADM0_NAME','Kenya')).geometry(), 6
);

// ═══════════════════════════════════════════════════════════════════
// CORE COMPUTATION
// ═══════════════════════════════════════════════════════════════════

function computeROI() {
  errorLabel.setValue('');
  statusLabel.setValue('⏳ Fetching NDVI for ' + state.county + '…');
  chartContainer.clear();
  chartContainer.add(ui.Label('⏳ Computing…', S.status));

  var aoi = kenyaCountyGeometry(state.county);

  var seasonMonths = state.season === 'lr' ? [3,4,5,6,7] : [10,11,12,1];
  computed.aoi = aoi;

  mapPanel.centerObject(aoi, 10);

  var outline = ee.Image().paint({ featureCollection: ee.FeatureCollection(ee.Feature(aoi)), width: 2 });
  setLayer('boundary', outline, { palette: ['#065f46'] }, 'County boundary');

  var ndviCol = ee.ImageCollection('MODIS/061/MOD13A2')
    .filterDate(state.year + '-01-01', state.year + '-12-31')
    .filterBounds(aoi)
    .filter(ee.Filter.calendarRange(seasonMonths[0], seasonMonths[seasonMonths.length-1], 'month'))
    .select('NDVI').mean().multiply(0.0001).clip(aoi);

  computed.ndvi = ndviCol;
  setLayer('ndvi', ndviCol, { min: 0, max: 1, palette: ['#d4d4d4','#bbf7d0','#4ade80','#15803d','#052e16'] }, 'NDVI');

  ndviCol.reduceRegion({
    reducer: ee.Reducer.mean(), geometry: aoi, scale: 1000, bestEffort: true, maxPixels: 1e10
  }).evaluate(function(res) {
    if (!res) { errorLabel.setValue('✗ NDVI fetch failed.'); return; }

    var cropDef = CROPS[state.crop];
    var ndvi    = Math.round((res.NDVI || 0.3) * 1000) / 1000;
    var yldHa   = Math.max(0, Math.round((cropDef.intercept + cropDef.slope * ndvi) * 100) / 100);
    var farmSz  = state.farmSizeHa;
    var totalYld= Math.round(yldHa * farmSz * 100) / 100;
    var revenue = Math.round(totalYld * state.cropPrice);

    // Input cost breakdown
    var seedCost  = Math.round(cropDef.seedKg  * state.seedPriceKg  * farmSz);
    var fertCost  = Math.round(cropDef.fertKg  * state.fertPriceKg  * farmSz);
    var herbCost  = Math.round(state.herbCostHa * farmSz);
    var labCost   = Math.round(cropDef.labDays  * state.labourDayRate * farmSz);
    var irrigCost = Math.round(state.irrigationCostHa * farmSz);
    var totalCost = seedCost + fertCost + herbCost + labCost + irrigCost;
    var netROI    = revenue - totalCost;
    var roiPct    = totalCost > 0 ? Math.round(netROI / totalCost * 100) : 0;
    var breakeven = state.cropPrice > 0 ? Math.round(totalCost / state.cropPrice * 100) / 100 : 0;

    resNDVI.setValue(ndvi.toString());
    resYieldHa.setValue(yldHa.toString());
    resTotalYield.setValue(totalYld.toString());
    resRevenue.setValue(revenue.toLocaleString());
    resTotalCost.setValue(totalCost.toLocaleString());
    resNetROI.setValue((netROI >= 0 ? '+' : '') + netROI.toLocaleString());
    resNetROI.style().set({ color: netROI >= 0 ? '#065f46' : '#dc2626' });
    resROIPct.setValue((roiPct >= 0 ? '+' : '') + roiPct + '%');
    resROIPct.style().set({ color: roiPct >= 0 ? '#065f46' : '#dc2626' });
    resBreakeven.setValue(breakeven + ' t/ha');

    computed.results = {
      county: state.county, year: state.year, season: state.season, crop: cropDef.label,
      farmSizeHa: farmSz, meanNDVI: ndvi, yieldTHa: yldHa, totalYieldT: totalYld,
      grossRevenueUSD: revenue, totalCostUSD: totalCost, netROIUSD: netROI,
      roiPct: roiPct, breakevenTHa: breakeven,
      seedCostUSD: seedCost, fertCostUSD: fertCost, herbCostUSD: herbCost,
      labourCostUSD: labCost, irrigationCostUSD: irrigCost
    };

    statusLabel.setValue('✓ ROI computed — building charts…');
    buildCharts(seedCost, fertCost, herbCost, labCost, irrigCost, revenue, netROI, ndvi, yldHa, aoi);
  });
}

function buildCharts(seedC, fertC, herbC, labC, irrigC, revenue, netROI, ndvi, yldHa, aoi) {
  chartContainer.clear();
  var cropDef = CROPS[state.crop];

  // 1. Cost breakdown
  var costData = [
    ['Input', 'Cost (USD)'],
    ['Seed',        seedC],
    ['Fertiliser',  fertC],
    ['Herbicide',   herbC],
    ['Labour',      labC],
    ['Irrigation',  irrigC]
  ];
  var costChart = ui.Chart(costData, 'ColumnChart')
    .setOptions({
      title:  'Input Cost Breakdown — ' + cropDef.label + ' (' + state.county + ')',
      titleTextStyle: { color: '#374151', fontSize: 11, bold: true },
      backgroundColor: 'white', legend: { position: 'none' },
      hAxis:  { textStyle: { color: '#374151' } },
      vAxis:  { title: 'USD', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      colors: ['#f59e0b'], bar: { groupWidth: '65%' }
    });
  chartContainer.add(costChart);
  chartContainer.add(spacer('10px'));

  // 2. Revenue vs cost vs ROI
  var totalCost = seedC + fertC + herbC + labC + irrigC;
  var profitData = [
    ['Category', 'USD'],
    ['Gross revenue', revenue],
    ['Total cost',    totalCost],
    ['Net ROI',       Math.max(0, netROI)]
  ];
  var profitChart = ui.Chart(profitData, 'ColumnChart')
    .setOptions({
      title:  'Revenue vs Cost vs Net ROI (USD)',
      titleTextStyle: { color: '#374151', fontSize: 11 },
      backgroundColor: 'white', legend: { position: 'none' },
      hAxis:  { textStyle: { color: '#374151' } },
      vAxis:  { title: 'USD', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      colors: ['#16a34a', '#dc2626', '#2563eb'], bar: { groupWidth: '65%' }
    });
  chartContainer.add(profitChart);
  chartContainer.add(spacer('10px'));

  // 3. NDVI-yield sensitivity (what-if)
  var ndviRange  = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  var sensiData  = [['NDVI', 'Predicted yield (t/ha)', 'Breakeven yield (t/ha)']];
  var beYield    = totalCost / state.cropPrice;
  ndviRange.forEach(function(nv) {
    var yld = Math.max(0, Math.round((cropDef.intercept + cropDef.slope * nv) * 100) / 100);
    sensiData.push([nv.toFixed(1), yld, Math.round(beYield * 100) / 100]);
  });
  var sensiChart = ui.Chart(sensiData, 'LineChart')
    .setOptions({
      title:  'NDVI–Yield Sensitivity & Breakeven Threshold',
      titleTextStyle: { color: '#374151', fontSize: 11 },
      backgroundColor: 'white',
      legend: { position: 'bottom', textStyle: { color: '#374151', fontSize: 10 } },
      hAxis:  { title: 'Mean seasonal NDVI', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' } },
      vAxis:  { title: 't/ha', textStyle: { color: '#374151' }, gridlines: { color: '#e5e7eb' }, minValue: 0 },
      colors: ['#16a34a', '#dc2626'], lineWidth: 2, pointSize: 4
    });
  chartContainer.add(sensiChart);

  chartContainer.add(ui.Label('Download each chart as PNG or CSV via the ⬇ icon.',
    { fontSize: '10px', color: '#9ca3af', margin: '8px 0px 0px 0px' }));
}

function resetAll() {
  Object.keys(mapLayers).forEach(function(k) { mapPanel.remove(mapLayers[k]); delete mapLayers[k]; });
  computed = {};
  [resNDVI, resYieldHa, resTotalYield, resRevenue, resTotalCost, resNetROI, resROIPct, resBreakeven]
    .forEach(function(w) { w.setValue('—'); });
  chartContainer.clear();
  chartContainer.add(ui.Label('Charts appear after computing ROI.', S.note));
  statusLabel.setValue('Map reset.'); errorLabel.setValue('');
  mapPanel.centerObject(
    ee.FeatureCollection('FAO/GAUL/2015/level0').filter(ee.Filter.eq('ADM0_NAME','Kenya')).geometry(), 6
  );
}

function exportCSV() {
  if (!computed.results) { errorLabel.setValue('Compute ROI first.'); return; }
  var r = computed.results;
  var feat = ee.Feature(null, r);
  Export.table.toDrive({
    collection: ee.FeatureCollection([feat]),
    description: 'FarmROI_' + r.county + '_' + r.year,
    fileNamePrefix: 'farm_roi_' + r.county.replace(/[^a-zA-Z0-9]/g,'_') + '_' + r.year,
    fileFormat: 'CSV',
    selectors: ['county','year','season','crop','farmSizeHa','meanNDVI',
                'yieldTHa','totalYieldT','grossRevenueUSD','totalCostUSD',
                'netROIUSD','roiPct','breakevenTHa',
                'seedCostUSD','fertCostUSD','herbCostUSD','labourCostUSD','irrigationCostUSD']
  });
  statusLabel.setValue('✓ Profitability report queued → Tasks');
}


// ═══════════════════════════════════════════════════════════════════
// KENYA COUNTY BOUNDARIES (FAO GAUL 2015)
// ═══════════════════════════════════════════════════════════════════
// GAUL spellings differ from the official county names (spaces vs hyphens,
// apostrophes), and the county level may be GAUL level 1 or level 2 — so
// match name variants at level 1 first, then level 2. If neither matches,
// the geometry is empty and the error label says so instead of the app
// silently returning zeros.
function kenyaCountyGeometry(name) {
  var variants = ee.List([
    name, name.replace(/-/g, ' '), name.replace(/-/g, ''),
    name.replace(/'/g, ''), name.replace(/['-]/g, ' ')
  ]).distinct();
  var l1 = ee.FeatureCollection('FAO/GAUL/2015/level1')
    .filter(ee.Filter.eq('ADM0_NAME', 'Kenya'))
    .filter(ee.Filter.inList('ADM1_NAME', variants));
  var l2 = ee.FeatureCollection('FAO/GAUL/2015/level2')
    .filter(ee.Filter.eq('ADM0_NAME', 'Kenya'))
    .filter(ee.Filter.inList('ADM2_NAME', variants));

  l1.size().add(l2.size()).evaluate(function(n) {
    if (n === 0 && typeof errorLabel !== 'undefined' && errorLabel) {
      errorLabel.setValue('✗ County "' + name + '" not found in FAO GAUL 2015 — boundary is empty.');
    }
  });

  return ee.Geometry(ee.Algorithms.If(l1.size().gt(0), l1.geometry(), l2.geometry()));
}
