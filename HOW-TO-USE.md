# Screw Conveyor Estimator — how to use

Preliminary design, fabrication BOQ and cost estimate for screw conveyors.
For budgeting and enquiry stage only (±20–25 %). It is not a final design.

## Opening it

Double-click **`index.html`** in this `app` folder. It opens in Edge or Chrome.
You don't need to install anything or be online.

To share it with your team, zip the whole `app` folder and send it. Each person unzips it and double-clicks `index.html`.

## The two tabs

### 1 Design
Your inputs are on the left. Live results are on the right, and they update as you type.

The inputs are eight numbered sections in working order. Click **? Guide** at the top for a short in-app guide (it also opens the first time the app is used).

- **1 · Duty** is always open: material, capacity (t/h), length, incline, screw diameter (*Auto*), material of construction and quantity. For a quick estimate this is all you need.
- Sections 2–8 are folded and pre-filled. Click a heading to open one. When folded, each heading shows a one-line summary of its current settings.
  - **2 · Material properties**: density, fill %, power factor λ, abrasiveness, temperature, lump size. Filled in automatically when you pick a material.
  - **3 · Screw**: pitch, flight type and construction, thickness, paddles, hand, centre pipe, screw material.
  - **4 · Shafts & bearings**: shaft size and material, end bearings, seals, hanger bearings, max one-piece length.
  - **5 · Drive**: drive arrangement, motor service factor.
  - **6 · Trough & construction**: trough type and material, thicknesses, section length, spouts, legs, paint.
  - **7 · Optional extras**: VFD, switches, gates, installation, and so on.
  - **8 · Project details**: client, project, tag, date. Used on the documents.
- The right side shows diameter, speed, motor, shaft and pipe, hangers, weight, the **selling price**, a sketch and the design checks. Open *Calculation details* to see every intermediate value.

The **status box** is green when the design passes every check. It turns orange when there are notes to read, and red when the design is not acceptable.

### 2 BOQ & cost
- **All-in rates (material + labour)**, shown right above the table. There's one AED/kg rate for each group:
  - **Screw:** flights and centre pipe.
  - **Machined parts:** shafts and bushings, machining included.
  - **Trough & casing:** trough, covers, end plates, flanges, spouts, hanger brackets.
  - **Supports & drive:** saddles, legs, drive base, guards.

  Change a rate and every line reprices at once.
- **One simple table:** Item · Qty · Unit · Weight kg · Rate · Amount, with a subtotal for each group.
  - Fabricated lines: amount = weight × all-in rate.
  - Stainless, Hardox and EN19 parts: the rate is multiplied by the factor set in *Other rates & prices*.
  - To use your own price for any line, type it in the Amount box. Clear the box to go back.
- **Price build-up:** set overhead, contingency and profit % directly here.
- **Other rates & prices** (folded): currency, SS/Hardox factors, painting per m², assembly rate, motor price formula, bolts, gaskets. Set them once. They are kept for every project.

The raw-material purchase list (stock sizes and buy weights including wastage) is not shown on screen. It is included in **Export Excel**.

Which sections you leave open or folded is remembered.

## Saving, printing, Excel

- **Save** keeps the project in this browser. **Open** lists saved projects.
- In the Open box, use **Download** or **Download all projects** to keep a backup file. That file can also be emailed to a colleague, who loads it with **Import file…**.
- **Print / PDF** prints the datasheet, sketch, BOQ and price build-up. To send a PDF, pick "Save as PDF" in the print dialog. To print without prices, untick *Include prices when printing* on the BOQ & cost tab.
- **Export Excel** downloads a formatted workbook (`BOQ_<project>_<tag>.xlsx`) with three sheets:
  - **BOQ**: project summary, then the yellow **rate cells** (four all-in AED/kg rates, overhead, contingency, profit, quantity), then the item table and the price build-up. Every amount is a live formula, so **change a yellow cell in Excel and the whole sheet recalculates**. Bought-out unit prices are yellow too. Lines you priced by hand in the app are marked *[price fixed by estimator]*.
  - **Purchase list**: stock sizes, length, net kg, wastage % and buy kg. This sheet is for purchasing.
  - **Design**: duty, screw, speed and power, construction, and all the design checks.
- **Export Word** downloads a techno-commercial proposal (`Proposal_<project>_<tag>.docx`), ready to edit and send:
  - **Letter block**: date, our reference, client, your reference, attention, and the subject. A blank subject becomes "Supply of screw conveyor <tag> — <t/h> <material>".
  - **1 · Scope of supply**, written from the design: screw, shafts, casing, spouts, bearings and seals, drive, supports, finish, any extras you ticked, and shop testing.
  - **2 · Technical datasheet**: duty, screw size and speed, absorbed power, motor, shaft and pipe, hangers, materials, approximate weight.
  - **3 · Commercial offer**: unit price × quantity, VAT and grand total, then validity, delivery, delivery basis and payment terms. The figures are rounded so the printed sums check exactly.
  - **4 · Exclusions** (an extra you ticked, such as installation or a control panel, is taken off this list) and **5 · General terms**.

  Fill these in section 8 first: attention, our reference, subject, VAT %, validity, delivery weeks, delivery basis, payment terms. Your company name, address and signatory come from `SC.COMPANY` at the end of `js/data.js`. Until that is filled, the proposal shows bracketed placeholders such as *[Your company name]*. If the design is "Not acceptable", the app asks before exporting and lists the problems in red at the end. Remove that note before sending.

> Projects are saved inside the browser on this PC. Clearing the browser history can delete them, so download a backup file regularly.

## How the numbers are calculated

| Item | Method | Source |
|---|---|---|
| Capacity and speed | Volume per revolution = π/4·(D² − d²)·pitch·fill, same as J&H. Capacity factors for cut flights, ribbon flights and paddles | J&H; CEMA Table C |
| Incline | Capacity reduced with angle, same curve as the J&H calculator | J&H |
| Speed limit | Recommended maximum rpm by material class and diameter. Product speed must also stay below 0.6 m/s | CEMA Table D; J&H |
| Power | Absorbed power P = Q·L·(λ + H)/367 — exactly the J&H calculator | J&H (DIN 15262) |
| Motor | Absorbed ÷ drive efficiency × service factor (1.25 default), rounded up to the next IEC size | — |
| Shaft and pipe | Full motor torque at screw speed against allowable shear (shaft ≈ 28 MPa, alloy ≈ 39 MPa, pipe ≈ 45 MPa) | Back-calculated from CEMA Table Q |
| Hangers | Screw split into sections no longer than the max one-piece length. Hangers are added until the sag (5wL⁴/384EI) is within 1 % of the diameter | J&H |
| Lumps | Radial clearance ÷ class ratio | CEMA Table E |
| Flight weight | Exact helicoid area × thickness × 1.10 forming allowance | Checked against catalog p.34 |
| Trough weight | Developed width = πA/2 + 2B + 2C, using CEMA trough dimensions | Checked against catalog p.47 |

The **Calculation details** box on the Design tab shows every intermediate value, so you can check a result by hand or against J&H.

### Comparing with J&H

Enter the same diameter, pitch and pipe as in J&H and you get **the same speed, product speed and absorbed power** (10 cases from the J&H website are built into `tests.html`). The app then adds what J&H leaves to you:

- **Motor size** — absorbed power × service factor, rounded up to a standard motor.
- **Auto-selection of the diameter** — the smallest standard screw within the recommended speed for the material. In the 10 test cases it picked the same size as the J&H user in 6 and one size away in the other 4.
- **Hanger bearings** — added automatically where the screw would sag more than 1 % of its diameter (J&H only turns the field red).
- **Weights and prices** — J&H has none. The app's screw weight is checked against catalog weights (within 3 %); J&H's own weight figure is 3–9 % higher because it approximates the flight.

A CEMA power figure is shown as a single reference line in *Calculation details*. It does not affect the design.

## Checking it still works

Open **`tests.html`**. It runs 69 checks: 10 cases run on the J&H website, the CEMA worked example, catalog weights, input validation and security. Every row should say **PASS**. Run it again after anyone changes the formulas.

## Quality and security

Before release the app was tested the way a software company tests a product:

- **Accuracy**: 69 automated checks against J&H, CEMA and catalog data.
- **Engineering logic**: 84,000 rule checks. For example, more capacity always means more power, a longer conveyor always weighs and costs more, an accepted design is always within its sag, torque and speed limits, and the price build-up always adds up.
- **Robustness**: 20,000 random designs, including deliberately wrong inputs (blank, negative, text, huge), with no crash and no blank or negative result.
- **Security**: imported project and rates files are checked field by field. Unknown fields are dropped, choices must be valid, text is length-limited and numbers must be real. A test file with hostile code in 104 places was imported with nothing run. A browser safety policy (Content-Security-Policy) also blocks any injected or remote code, and the app makes no network calls.
- **Excel**: files open in Excel without repair. Text that looks like a formula (`=`, `+`, `@`) is stored as plain text, so it cannot run.
- **Data safety**: Save warns before replacing a project with the same name, and says so if the browser cannot store data (private mode or full storage).


## Limits — when to get a detailed design

- Vertical screws (> 45°), feeder screws (flood-loaded inlets), live-bottom bins and screw presses are not covered.
- Materials that are sticky, hot (> 200 °C), explosive or food-grade (needing a polished finish) need specialist review.
- Bought-out prices (motor, bearings, extras) are budget formulas. Replace them with vendor quotes for a firm offer.
- The material library holds typical values. Use your client's test data when you have it.

## Files

```
app/
  index.html      ← open this
  tests.html      ← verification checks
  css/app.css     ← look and feel
  js/data.js      ← tables: materials, sizes, pipes, CEMA factors, default rates
  js/engine.js    ← all calculations (design, BOQ, costing)
  js/ui.js        ← screens, saving, printing
  js/xlsx.js      ← Excel file writer (no internet or add-ins needed)
  js/export.js    ← what goes into the Excel BOQ
  js/docx.js      ← the Word proposal (letter, scope, datasheet, prices, terms)
  js/zip.js       ← file packaging shared by the Excel and Word exports
```

To add a material or change a default, edit `js/data.js`. The comments in the file say what each number is. Or ask Claude Code to do it.
