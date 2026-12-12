/* =====================================================================
   Word proposal export — SC.exportProposalDocx(S) → { blob, filename }
   Builds a techno-commercial offer (.docx) from the current project:
   letter block · scope of supply · technical datasheet · commercial
   summary · exclusions · terms. No libraries; packaged with SC.zip.
   Company details come from SC.COMPANY (data.js).
   ===================================================================== */
(function(){
  const D_ = SC.DATA;
  /* ---------- XML helpers ---------- */
  const x = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
                                          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const ACCENT = '1F3864';
  /* run: text with optional formatting { b, i, sz (pt), color } */
  const run = (t, o = {}) => {
    const pr = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? `<w:color w:val="${o.color}"/>` : '') + (o.sz ? `<w:sz w:val="${o.sz*2}"/>` : '');
    return String(t).split('\n').map((line, k) => (k ? '<w:r><w:br/></w:r>' : '') +
      `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x(line)}</w:t></w:r>`).join('');
  };
  /* paragraph: content = string or array of [text, fmt]; o = { style, align, after, before, keep, ind } */
  const para = (content, o = {}) => {
    const runs = Array.isArray(content) ? content.map(c => Array.isArray(c) ? run(c[0], c[1]) : run(c)).join('') : run(content, o.r || {});
    const pr = (o.style ? `<w:pStyle w:val="${o.style}"/>` : '') + (o.keep ? '<w:keepNext/>' : '') +
      ((o.after != null || o.before != null) ? `<w:spacing${o.before != null ? ` w:before="${o.before}"` : ''}${o.after != null ? ` w:after="${o.after}"` : ''}/>` : '') +
      (o.ind ? `<w:ind w:left="${o.ind}" w:hanging="${o.hang || 0}"/>` : '') + (o.align ? `<w:jc w:val="${o.align}"/>` : '');
    return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${runs}</w:p>`;
  };
  const h1 = t => para(t, { style:'Heading1', keep:true });
  const item = (no, text) => para([[no + '\t', { b:true }], text], { ind:567, hang:567, after:60 });
  /* table: rows = array of arrays of cell text (or { t, b, align, fill }); widths in % (sum 100) */
  function table(rows, widths, o = {}){
    const W = 9638;                                           // A4 text width in twips (2 cm margins)
    const tw = widths.map(p => Math.round(W*p/100));
    const cell = (c, k, head) => {
      const v = (c && typeof c === 'object') ? c : { t:c };
      const fill = v.fill || (head ? 'D9E2F3' : '');
      return `<w:tc><w:tcPr><w:tcW w:w="${tw[k]}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}</w:tcPr>` +
        para(v.t == null ? '' : String(v.t), { align:v.align, after:0, r:{ b:head || v.b } }) + '</w:tc>';
    };
    return `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="${W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      `<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid>${tw.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>` +
      rows.map((r, i) => `<w:tr>${i === 0 && o.header ? '<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${r.map((c, k) => cell(c, k, i === 0 && o.header)).join('')}</w:tr>`).join('') +
      '</w:tbl>' + para('', { after:80 });
  }

  /* ---------- number formatting ---------- */
  const fmt = (n, dp = 0) => isFinite(n) ? Number(n).toLocaleString('en-US', { minimumFractionDigits:dp, maximumFractionDigits:dp }) : '—';
  const dateText = iso => { const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' }); };
  const ph = (v, label) => (v && String(v).trim()) ? String(v).trim() : `[${label}]`;   // placeholder when blank

  SC.exportProposalDocx = function(S){
    const R = S.R, B = S.B, C = S.C, i = S.inp, rates = S.rates;
    const co = Object.assign({ name:'', address:'', phone:'', email:'', web:'', signatory:'', title:'' }, SC.COMPANY || {});
    const cur = rates.currency || 'AED';
    const mdp = ['OMR', 'KWD', 'BHD'].includes(cur) ? 3 : 0;          // 3-decimal currencies
    const money = n => `${cur} ${fmt(n, mdp)}`;
    const num = (v, d) => { const n = parseFloat(v); return isFinite(n) && n >= 0 ? n : d; };
    const vat = num(i.vatPct, 5), validity = num(i.validityDays, 30), weeks = num(i.deliveryWeeks, 10);
    const qty = C.qty, plural = qty > 1 ? 's' : '';
    const has = name => B.items.some(it => it.name === name) || B.bought.some(b => b.name === name);
    const bo = name => B.bought.find(b => b.name === name);
    const mocLabel = k => (D_.mocs[k] || D_.mocs.MS).label;
    const extrasOn = D_.extras.filter(e => (i.extras[e.key] || {}).on);
    const subject = (i.subject && i.subject.trim()) || `Supply of screw conveyor${plural}${i.tag ? ' ' + i.tag : ''} — ${fmt(R.Qt, 1)} t/h ${i.matName}`;
    const body = [];
    const P = (c, o) => body.push(para(c, o));

    /* ----- letterhead ----- */
    P([[ph(co.name, 'Your company name'), { b:true, sz:16, color:ACCENT }]], { after:0 });
    const contact = [co.address, co.phone && 'Tel ' + co.phone, co.email, co.web].filter(Boolean).join('  ·  ');
    P([[contact || '[Company address · phone · e-mail]', { sz:8.5, color:'595959' }]], { after:240 });

    /* ----- letter block ----- */
    body.push(table([
      [{ t:'Date', b:true }, dateText(i.date), { t:'Our ref.', b:true }, ph(i.reference, 'Reference no.')],
      [{ t:'To', b:true }, ph(i.client, 'Client company'), { t:'Your ref.', b:true }, i.project || '—'],
      [{ t:'Attention', b:true }, ph(i.attention, 'Contact person'), { t:'From', b:true }, ph(co.signatory || i.preparedBy, 'Name')]
    ], [14, 40, 14, 32]));
    P([['Subject: ', { b:true }], [subject, { b:true }]], { after:200 });
    P('Dear Sir / Madam,');
    P(`Thank you for your enquiry. We are pleased to submit our techno-commercial proposal for the design, fabrication and supply of ${qty} screw conveyor${plural} for ${fmt(R.Qt, 1)} t/h of ${i.matName}, as detailed below.`, { after:200 });

    /* ----- 1. scope of supply ----- */
    body.push(h1('1.  Scope of supply'));
    P(`Each conveyor${qty > 1 ? ` (${qty} nos)` : ''} comprises:`);
    let n = 0; const S1 = t => body.push(item(`1.${++n}`, t));
    S1(`Screw: Ø${R.Dmm} mm × ${R.Pmm} mm pitch, ${R.flt.label.toLowerCase()}, ${R.tFl} mm thick ${R.fab.label.split(' (')[0].toLowerCase()} flights in ${mocLabel(i.mocScrew)}, ${i.hand === 'LH' ? 'left' : 'right'}-hand, on ${R.pipe.label} centre pipe (Ø${R.pipe.od} × ${R.pipe.t} mm), in ${R.nSec} section${R.nSec > 1 ? 's' : ''}.`);
    S1(`Shafts: drive and tail shaft${R.hangers > 0 ? `, ${R.hangers} coupling shaft${R.hangers > 1 ? 's' : ''}` : ''}, Ø${R.shaftMm} mm ${R.sMat.label}, machined, keyed and cross-drilled, with internal collars.`);
    const tLabel = (D_.troughTypes[i.trough] || D_.troughTypes.U).label.split(' (')[0];
    S1(`Casing: ${tLabel}, ${fmt(B.geom.tTrMm, 1)} mm ${mocLabel(i.mocTrough)}, ${fmt(R.L, 2)} m overall, in ${B.geom.nT} bolted section${B.geom.nT > 1 ? 's' : ''} with flanged joints` +
       `${has('Trough covers') ? ', bolted covers' : ''}, and end plates with bearing mountings.`);
    S1(`Feed and discharge: ${B.geom.nIn} inlet spout${B.geom.nIn === 1 ? '' : 's'} and ${B.geom.nOut} discharge spout${B.geom.nOut === 1 ? '' : 's'}, flanged.`);
    const eb = bo('End bearings'), sl = bo('Shaft seals'), hb = bo('Hanger bearings');
    S1(`Bearings and seals: ${eb ? eb.spec.split(',')[0] : 'end bearings'} at both ends, ${sl ? sl.spec.split(',')[0].toLowerCase() : 'shaft seals'}${hb ? `, ${R.hangers} intermediate hanger bearing${R.hangers > 1 ? 's' : ''} (${R.hb.label.toLowerCase()})` : ''}.`);
    const driveExtra = has('Flexible coupling') ? 'flexible coupling and coupling guard' : has('Chain & sprocket set') ? 'chain and sprockets with guard' : has('V-belt drive set') ? 'V-belt drive with guard' : 'torque arm';
    S1(`Drive: ${R.motorKw} kW geared motor (${R.drive.label.split(' (')[0].toLowerCase()}), output about ${fmt(R.N, 0)} rpm, with ${driveExtra} and drive base.`);
    S1(`Supports: ${B.geom.nSup} trough saddles / feet${has('Support trestles') ? ` with ${fmt(num(i.legH, 0), 2)} m support trestles` : ''}.`);
    const paint = B.services.find(s => /paint/i.test(s.name)), pickle = B.services.find(s => /Pickling/.test(s.name));
    S1(`Finish: ${paint ? paint.spec : ''}${paint && pickle ? '; ' : ''}${pickle ? 'stainless steel parts pickled and passivated' : ''}${!paint && !pickle ? 'as per our standard' : ''}.`);
    extrasOn.forEach(e => S1(`${e.label}.`));
    S1('Shop assembly, alignment and no-load test run; general fasteners and gaskets.');

    /* ----- 2. technical datasheet ----- */
    body.push(h1('2.  Technical datasheet (per conveyor)'));
    const ds = [
      ['Material conveyed', i.matName], ['Bulk density', `${fmt(R.mat.rho)} kg/m³`],
      ['Design capacity', `${fmt(R.Qt, 1)} t/h (${fmt(R.Qv, 1)} m³/h)`], ['Conveyor length / incline', `${fmt(R.L, 2)} m / ${fmt(R.theta, 1)}°`],
      ['Screw diameter × pitch', `Ø${R.Dmm} × ${R.Pmm} mm`], ['Screw speed', `${fmt(R.N, 1)} rpm`],
      ['Trough fill', `${fmt(R.fillRun*100)} %`], ['Absorbed power', `${fmt(R.power.absorbedKw, 2)} kW`],
      ['Installed motor', `${R.motorKw} kW`], ['Shaft / centre pipe', `Ø${R.shaftMm} mm / Ø${R.pipe.od} × ${R.pipe.t} mm`],
      ['Hanger bearings', R.hangers > 0 ? `${R.hangers} (${R.hb.label.toLowerCase()})` : 'None'],
      ['Material of construction', `Screw ${i.mocScrew} · casing ${i.mocTrough} · supports ${i.mocStruct}`],
      ['Approximate weight', `${fmt(Math.round(B.totals.net/10)*10)} kg (fabricated, excl. motor)`]
    ];
    const half = Math.ceil(ds.length/2);
    const dsRows = [];
    for (let k = 0; k < half; k++){ const a = ds[k], b = ds[k + half] || ['', '']; dsRows.push([{ t:a[0], b:true, fill:'F2F2F2' }, a[1], { t:b[0], b:true, fill:b[0] ? 'F2F2F2' : '' }, b[1]]); }
    body.push(table(dsRows, [22, 28, 22, 28]));
    P([['Dimensions and ratings are preliminary and will be confirmed in the general arrangement drawing submitted for approval.', { i:true, sz:8.5, color:'595959' }]], { after:120 });

    /* ----- 3. commercial ----- */
    body.push(h1('3.  Commercial offer'));
    // round the unit price first so the printed sums check exactly: unit × qty = total; total + VAT = grand total
    const rnd = v => { const f = Math.pow(10, mdp); return Math.round(v*f)/f; };
    const unit = rnd(C.sellUnit), total = rnd(unit*qty), vatAmt = rnd(total*vat/100);
    body.push(table([
      ['Item', 'Description', 'Qty', `Unit price (${cur})`, `Total (${cur})`],
      ['1', `Screw conveyor${i.tag ? ' ' + i.tag : ''}, Ø${R.Dmm} mm × ${fmt(R.L, 2)} m, ${R.motorKw} kW — as per scope above`, { t:qty, align:'center' }, { t:fmt(unit, mdp), align:'right' }, { t:fmt(total, mdp), align:'right' }],
      [{ t:'', fill:'F2F2F2' }, { t:'Total, excluding VAT', b:true, fill:'F2F2F2' }, { t:'', fill:'F2F2F2' }, { t:'', fill:'F2F2F2' }, { t:fmt(total, mdp), b:true, align:'right', fill:'F2F2F2' }],
      ['', `VAT ${fmt(vat, vat % 1 ? 1 : 0)} %`, '', '', { t:fmt(vatAmt, mdp), align:'right' }],
      [{ t:'', fill:'D9E2F3' }, { t:'Total, including VAT', b:true, fill:'D9E2F3' }, { t:'', fill:'D9E2F3' }, { t:'', fill:'D9E2F3' }, { t:fmt(total + vatAmt, mdp), b:true, align:'right', fill:'D9E2F3' }]
    ], [7, 50, 7, 18, 18], { header:true }));
    body.push(table([
      [{ t:'Prices', b:true, fill:'F2F2F2' }, `In ${cur}, firm for the scope above.`],
      [{ t:'Validity', b:true, fill:'F2F2F2' }, `${fmt(validity)} days from the date of this offer.`],
      [{ t:'Delivery', b:true, fill:'F2F2F2' }, `${fmt(weeks)} weeks from receipt of purchase order, advance payment and approved drawings.`],
      [{ t:'Delivery basis', b:true, fill:'F2F2F2' }, ph(i.deliveryBasis, 'Delivery basis')],
      [{ t:'Payment terms', b:true, fill:'F2F2F2' }, ph(i.paymentTerms, 'Payment terms')]
    ], [22, 78]));

    /* ----- 4. exclusions ----- */
    body.push(h1('4.  Exclusions'));
    const ex = ['Civil and foundation works, and supporting steel structure beyond the supports listed in the scope.',
      ...(extrasOn.some(e => e.key === 'panel') ? [] : ['Electrical control panel, starters and switchgear.']),
      'Power and control cabling, cable trays and earthing.',
      ...(extrasOn.some(e => e.key === 'install') ? [] : ['Site installation, erection and commissioning.']),
      'Unloading, storage and handling at site; cranes and scaffolding.',
      'Permits, approvals and third-party inspection unless listed.',
      'Any item not specifically listed in the scope of supply.'];
    ex.forEach((t, k) => body.push(item(`4.${k + 1}`, t)));

    /* ----- 5. terms ----- */
    body.push(h1('5.  General terms'));
    ['Warranty: 12 months from commissioning or 18 months from delivery, whichever is earlier, against defects in design, material and workmanship. Wear parts are excluded.',
     'General arrangement drawing will be submitted for approval within two weeks of order. Changes after approval may affect price and delivery.',
     'The offer is based on the duty and material data stated in the datasheet. Different conditions require re-confirmation.',
     'Neither party is liable for delays caused by force majeure.',
     'Our standard terms and conditions of sale apply.'].forEach((t, k) => body.push(item(`5.${k + 1}`, t)));

    /* ----- closing ----- */
    P('We trust our offer meets your requirements and look forward to your valued order. Please contact us for any clarification.', { before:200, after:240 });
    P('Yours faithfully,', { after:480, keep:true });
    P([[ph(co.signatory || i.preparedBy, 'Name'), { b:true }]], { after:0, keep:true });
    if (co.title) P(co.title, { after:0, keep:true });
    P(ph(co.name, 'Your company name'));
    if (R.status !== 'ok') P([['Internal note — remove before sending: ' + R.checks.filter(c => c.lvl !== 'ok').map(c => c.msg).join(' '), { i:true, sz:8, color:'C00000' }]], { before:240 });

    /* ---------- package ---------- */
    const ref = ph(i.reference, 'Reference no.');
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W}><w:body>${body.join('')}
<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/>
<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>
</w:body></w:document>`;
    const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr ${W}><w:p><w:pPr><w:pStyle w:val="Footer"/><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs></w:pPr>${run(`${ph(co.name, 'Your company name')}  ·  Ref. ${ref}`)}<w:r><w:tab/></w:r>${run('Page ')}<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>${run(' of ')}<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
<w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${ACCENT}"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr>
<w:rPr><w:b/><w:color w:val="${ACCENT}"/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="7F7F7F"/><w:sz w:val="16"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblBorders>
<w:top w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/><w:left w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>
<w:right w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>
</w:tblBorders></w:tblPr></w:style>
</w:styles>`;
    const Z = SC.zip.text;
    const files = [
      Z('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`),
      Z('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`),
      Z('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${x(subject)}</dc:title><dc:creator>${x(co.name || 'Screw Conveyor Estimator')}</dc:creator></cp:coreProperties>`),
      Z('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`),
      Z('word/document.xml', document),
      Z('word/styles.xml', styles),
      Z('word/footer1.xml', footer)
    ];
    const safe = s => String(s || '').replace(/[^\p{L}\p{N}\-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 60);
    return {
      blob: SC.zip.build(files, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
      filename: `Proposal_${safe(i.project) || 'Project'}_${safe(i.tag) || 'SC'}.docx`
    };
  };
})();
