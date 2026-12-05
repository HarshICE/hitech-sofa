// English + Hindi text. Use t(key, vars). Vars in {braces}; measurements are passed already formatted.

const en = {
  appTitle: 'Sofa Designer',
  appSub: 'Measured drawings for custom sofas',
  save: 'Save', projects: 'Projects', newDesign: 'New', print: 'Print / PDF', shareImg: 'Share image', download: 'Download image',
  saved: 'Saved', noProjects: 'No saved projects yet.', open: 'Open', del: 'Delete', close: 'Close',
  confirmNew: 'Start a new design? Unsaved changes will be lost.', confirmDel: 'Delete this project?',

  secClient: 'Client', secLayout: 'Layout', secSize: 'Size', secComfort: 'Comfort', secStyle: 'Style',
  secBack: 'Back & side design', secFoam: 'Foam & frame',
  clientName: 'Client name', site: 'Room / site', notes: 'Notes', photos: 'Reference photos',
  addPhotos: 'Add photos', photosHint: 'Photos stay on this device. They print on the drawing sheet.',

  layout_straight: 'Straight', layout_L: 'L-shape (corner)', layout_lounger: 'L with lounger', layout_U: 'U-shape',
  returnSide: 'Return on', side_left: 'Left', side_right: 'Right',
  sizeBy: 'Size by', sizeBy_length: 'Wall / length', sizeBy_seats: 'No. of seats',
  mainLength: 'Main length', returnLength: 'Return length', loungerLength: 'Lounger length',
  mainSeats: 'Seats (main)', returnSeats: 'Seats (each return)', auto: 'Auto',
  seatWTarget: 'Width per seat', loungerW: 'Lounger width',
  lengthHint: 'Measured across the back, arm to arm (outer).',
  returnHint: 'Measured from the back wall to the front of the return arm.',

  depth_upright: 'Upright', depth_standard: 'Standard', depth_deep: 'Deep lounge',
  seatDepth: 'Seat depth', seatH: 'Seat height', overallH: 'Overall height',

  armStyle: 'Arms', arm_track: 'Track', arm_slim: 'Slim', arm_rolled: 'Rolled', arm_shell: 'Curved wood shell', arm_none: 'No arms',
  armW: 'Arm width', armH: 'Arm height',
  backStyle: 'Back (front look)', back_loose: 'Loose cushions', back_tight: 'Tight back', back_channel: 'Channel stitched',
  backCushion: 'Back cushion thickness',
  legStyle: 'Legs', leg_tapered: 'Tapered wood', leg_block: 'Block wood', leg_metal: 'Metal', leg_plinth: 'Hidden plinth',
  legH: 'Leg height',
  backFinish: 'Back & outer side finish', backFinishHint: 'How the back and the outer sides look. Tap one to apply it.',
  finish_plain: 'Plain fabric', finish_channel: 'Channel lines', finish_woodband: 'Fabric + wood base', finish_shell: 'Full wood',
  seatFoam: 'Seat foam', baseFrame: 'Base frame (auto)',

  sumSize: 'Overall size', sumSeats: 'Seating', sumSeatW: 'Per seat', sumDepth: 'Depth',
  persons: '{n} persons', checks: 'Checks', allGood: 'Sizes look good.',
  zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit', tabEdit: 'Design', tabDrawing: 'Drawing',

  // drawing sheet
  sheetTitle: 'FURNITURE SHOP DRAWING',
  vFront: 'FRONT ELEVATION', vBack: 'BACK ELEVATION', vPlan: 'TOP VIEW (PLAN)', vSide: 'SIDE ELEVATION (ARM END)',
  vSection: 'SECTION (CUT THROUGH SEAT)', vReturnSide: 'SIDE ELEVATION (RETURN END)', vLoungerSide: 'SIDE ELEVATION (LOUNGER SIDE)',
  vSchedule: 'SEAT SCHEDULE', vSpecs: 'MATERIAL & SPECIFICATIONS', vLegend: 'MATERIAL LEGEND', vNotes: 'NOTES', vRef: 'CLIENT REFERENCE',
  dOverallL: 'Overall Length', dOverallH: 'Overall Height', dOverallD: 'Overall Depth', dSeatH: 'Seat Height', dSeatD: 'Seat Depth',
  dLegH: 'Leg', dArmH: 'Arm Height', dBackH: 'Back Cushion', dReturn: 'Return Length', dLounger: 'Lounger',
  lBackCushion: 'Back cushion foam', lBackSupport: 'Back support foam', lSeatFoam: 'Seat cushion foam', lFrame: 'Base frame wood + ply',
  lBackFrame: 'Back frame', lLeg: 'Leg height',
  mWood: 'Wood / frame', mFabric: 'Fabric', mFoamSeat: 'Foam (seat)', mFoamBack: 'Foam (back)', mPly: 'Ply / frame (section)',
  sMain: 'Main', sCorner: 'Corner seat', sReturn: 'Return', sLounger: 'Lounger', sTotal: 'Total seating',
  seatsOf: '{n} × {w}', seatsNone: 'filler {w}',
  specLayout: 'Layout', specSize: 'Overall size', specSeatH: 'Seat height', specSeatD: 'Seat depth', specSeatW: 'Seat width',
  specArms: 'Arms', specBack: 'Back', specFinish: 'Back finish', specLegs: 'Legs', specSeatFoam: 'Seat foam', specFrame: 'Base frame', specBackFoam: 'Back foam',
  returnOnSide: 'return on {side}', sideL: 'left', sideR: 'right',
  note1: 'All dimensions in feet & inches.', note2: 'Do not scale the drawing.', note3: 'Sizes may vary ± ½".',
  note4: 'Confirm fabric & finish with sample.',
  tProject: 'PROJECT', tSite: 'ROOM / SITE', tDate: 'DATE', tScale: 'SCALE', tDwg: 'DWG NO.', tBy: 'HI TECH SOFA · SURAT',

  // warnings
  warnSeatTight: 'Seats are tight: {w} each. With {n2} seats each seat becomes {alt}.',
  warnSeatWide: 'Seats are wide: {w} each. With {n2} seats each seat becomes {alt}.',
  warnGapMain: 'Main run has {w} between the corners but no seat. Make it longer or shorter.',
  warnReturnGap: 'Return has only {w} for seats, too small for one seat. Make the return at least {min}.',
  warnReturnShort: 'Return is shorter than corner + arm. Minimum return is {min}.',
  warnRetTight: 'Return seats are tight: {w} each.',
  warnRetWide: 'Return seats are wide: {w} each.',
  warnLoungerShort: 'Lounger is short for legs. Usual minimum is {min}.',
  warnLoungerLong: 'Lounger is longer than 6\'0". Check room walkway.',
  warnLoungerNarrow: 'Lounger seat is only {w} wide. 24" or more is comfortable.',
  warnFrameThin: 'Base frame is only {f}. Reduce leg height or foam, or raise the seat.',
  warnBackLow: 'Back is only {h} above the seat. 14" or more is comfortable.',
  warnArmHigh: 'Arms are taller than the back.',
  warnArmLow: 'Arms are barely above the seat.',
  warnSeatH: 'Seat height {h} is unusual. 16"–18" is standard.',
  warnDeep: 'Deep seat: good for lounging, add back pillows for upright sitting.',
};

const hi = {
  appTitle: 'सोफा डिज़ाइनर',
  appSub: 'कस्टम सोफा के नाप वाले ड्रॉइंग',
  save: 'सेव करें', projects: 'प्रोजेक्ट', newDesign: 'नया', print: 'प्रिंट / PDF', shareImg: 'फोटो शेयर करें', download: 'फोटो डाउनलोड',
  saved: 'सेव हो गया', noProjects: 'अभी कोई प्रोजेक्ट सेव नहीं है।', open: 'खोलें', del: 'हटाएँ', close: 'बंद करें',
  confirmNew: 'नया डिज़ाइन शुरू करें? बिना सेव किए बदलाव हट जाएँगे।', confirmDel: 'यह प्रोजेक्ट हटाएँ?',

  secClient: 'ग्राहक', secLayout: 'लेआउट', secSize: 'साइज़', secComfort: 'आराम', secStyle: 'स्टाइल',
  secBack: 'पीछे और साइड का डिज़ाइन', secFoam: 'फोम और फ्रेम',
  clientName: 'ग्राहक का नाम', site: 'कमरा / साइट', notes: 'नोट्स', photos: 'रेफरेंस फोटो',
  addPhotos: 'फोटो जोड़ें', photosHint: 'फोटो इसी फोन में रहती हैं। ड्रॉइंग शीट पर प्रिंट होती हैं।',

  layout_straight: 'सीधा', layout_L: 'L-शेप (कॉर्नर)', layout_lounger: 'L लाउंजर के साथ', layout_U: 'U-शेप',
  returnSide: 'रिटर्न किस तरफ', side_left: 'बाएँ', side_right: 'दाएँ',
  sizeBy: 'साइज़ किससे', sizeBy_length: 'दीवार / लंबाई', sizeBy_seats: 'सीटों की गिनती',
  mainLength: 'मुख्य लंबाई', returnLength: 'रिटर्न लंबाई', loungerLength: 'लाउंजर लंबाई',
  mainSeats: 'सीटें (मुख्य)', returnSeats: 'सीटें (हर रिटर्न)', auto: 'ऑटो',
  seatWTarget: 'हर सीट की चौड़ाई', loungerW: 'लाउंजर चौड़ाई',
  lengthHint: 'पीछे से नापें, एक हत्थे से दूसरे हत्थे तक (बाहर से)।',
  returnHint: 'पीछे की दीवार से रिटर्न के हत्थे के आगे तक।',

  depth_upright: 'सीधा बैठना', depth_standard: 'स्टैंडर्ड', depth_deep: 'गहरा लाउंज',
  seatDepth: 'सीट की गहराई', seatH: 'सीट की ऊँचाई', overallH: 'कुल ऊँचाई',

  armStyle: 'हत्थे', arm_track: 'सीधे', arm_slim: 'पतले', arm_rolled: 'गोल रोल', arm_shell: 'घुमावदार लकड़ी शेल', arm_none: 'बिना हत्थे',
  armW: 'हत्थे की चौड़ाई', armH: 'हत्थे की ऊँचाई',
  backStyle: 'बैक (आगे से)', back_loose: 'अलग कुशन', back_tight: 'फिक्स बैक', back_channel: 'चैनल सिलाई',
  backCushion: 'बैक कुशन मोटाई',
  legStyle: 'पाए', leg_tapered: 'पतले होते लकड़ी', leg_block: 'चौकोर लकड़ी', leg_metal: 'मेटल', leg_plinth: 'छुपा बेस',
  legH: 'पाए की ऊँचाई',
  backFinish: 'पीछे और बाहर की साइड का फिनिश', backFinishHint: 'पीछे और बाहरी साइड कैसी दिखेगी। लगाने के लिए एक पर टैप करें।',
  finish_plain: 'सादा कपड़ा', finish_channel: 'चैनल लाइन', finish_woodband: 'कपड़ा + लकड़ी पट्टी', finish_shell: 'पूरी लकड़ी',
  seatFoam: 'सीट फोम', baseFrame: 'बेस फ्रेम (ऑटो)',

  sumSize: 'कुल साइज़', sumSeats: 'बैठक', sumSeatW: 'हर सीट', sumDepth: 'गहराई',
  persons: '{n} लोग', checks: 'जाँच', allGood: 'नाप ठीक हैं।',
  zoomIn: 'बड़ा करें', zoomOut: 'छोटा करें', fit: 'फिट', tabEdit: 'डिज़ाइन', tabDrawing: 'ड्रॉइंग',

  sheetTitle: 'फर्नीचर शॉप ड्रॉइंग',
  vFront: 'सामने का दृश्य', vBack: 'पीछे का दृश्य', vPlan: 'ऊपर से (प्लान)', vSide: 'साइड दृश्य (हत्था)',
  vSection: 'सेक्शन (सीट के बीच से)', vReturnSide: 'साइड दृश्य (रिटर्न)', vLoungerSide: 'साइड दृश्य (लाउंजर)',
  vSchedule: 'सीट सूची', vSpecs: 'सामग्री और विवरण', vLegend: 'सामग्री संकेत', vNotes: 'नोट्स', vRef: 'ग्राहक रेफरेंस',
  dOverallL: 'कुल लंबाई', dOverallH: 'कुल ऊँचाई', dOverallD: 'कुल गहराई', dSeatH: 'सीट ऊँचाई', dSeatD: 'सीट गहराई',
  dLegH: 'पाया', dArmH: 'हत्था ऊँचाई', dBackH: 'बैक कुशन', dReturn: 'रिटर्न लंबाई', dLounger: 'लाउंजर',
  lBackCushion: 'बैक कुशन फोम', lBackSupport: 'बैक सपोर्ट फोम', lSeatFoam: 'सीट कुशन फोम', lFrame: 'बेस फ्रेम लकड़ी + प्लाई',
  lBackFrame: 'बैक फ्रेम', lLeg: 'पाए की ऊँचाई',
  mWood: 'लकड़ी / फ्रेम', mFabric: 'कपड़ा', mFoamSeat: 'फोम (सीट)', mFoamBack: 'फोम (बैक)', mPly: 'प्लाई / फ्रेम (सेक्शन)',
  sMain: 'मुख्य', sCorner: 'कॉर्नर सीट', sReturn: 'रिटर्न', sLounger: 'लाउंजर', sTotal: 'कुल बैठक',
  seatsOf: '{n} × {w}', seatsNone: 'फिलर {w}',
  specLayout: 'लेआउट', specSize: 'कुल साइज़', specSeatH: 'सीट ऊँचाई', specSeatD: 'सीट गहराई', specSeatW: 'सीट चौड़ाई',
  specArms: 'हत्थे', specBack: 'बैक', specFinish: 'पीछे का फिनिश', specLegs: 'पाए', specSeatFoam: 'सीट फोम', specFrame: 'बेस फ्रेम', specBackFoam: 'बैक फोम',
  returnOnSide: 'रिटर्न {side}', sideL: 'बाएँ', sideR: 'दाएँ',
  note1: 'सभी नाप फुट और इंच में।', note2: 'ड्रॉइंग को स्केल से न नापें।', note3: 'नाप ± ½" बदल सकते हैं।',
  note4: 'कपड़ा और फिनिश सैंपल से पक्का करें।',
  tProject: 'प्रोजेक्ट', tSite: 'कमरा / साइट', tDate: 'तारीख', tScale: 'स्केल', tDwg: 'ड्रॉइंग नं.', tBy: 'हाई टेक सोफा · सूरत',

  warnSeatTight: 'सीटें तंग हैं: हर सीट {w}। {n2} सीट करने पर हर सीट {alt} होगी।',
  warnSeatWide: 'सीटें चौड़ी हैं: हर सीट {w}। {n2} सीट करने पर हर सीट {alt} होगी।',
  warnGapMain: 'मुख्य हिस्से में कॉर्नर के बीच {w} जगह है पर सीट नहीं। लंबाई बढ़ाएँ या घटाएँ।',
  warnReturnGap: 'रिटर्न में सीट के लिए सिर्फ {w} है, एक सीट के लिए कम। रिटर्न कम से कम {min} रखें।',
  warnReturnShort: 'रिटर्न कॉर्नर + हत्थे से छोटा है। कम से कम {min} चाहिए।',
  warnRetTight: 'रिटर्न की सीटें तंग हैं: हर सीट {w}।',
  warnRetWide: 'रिटर्न की सीटें चौड़ी हैं: हर सीट {w}।',
  warnLoungerShort: 'लाउंजर पैरों के लिए छोटा है। आम तौर पर कम से कम {min}।',
  warnLoungerLong: 'लाउंजर 6\'0" से लंबा है। कमरे में चलने की जगह देखें।',
  warnLoungerNarrow: 'लाउंजर सीट सिर्फ {w} चौड़ी है। 24" या ज़्यादा आरामदायक है।',
  warnFrameThin: 'बेस फ्रेम सिर्फ {f} है। पाए या फोम कम करें, या सीट ऊँची करें।',
  warnBackLow: 'बैक सीट से सिर्फ {h} ऊँचा है। 14" या ज़्यादा आरामदायक है।',
  warnArmHigh: 'हत्थे बैक से ऊँचे हैं।',
  warnArmLow: 'हत्थे सीट से मुश्किल से ऊपर हैं।',
  warnSeatH: 'सीट की ऊँचाई {h} असामान्य है। 16"–18" स्टैंडर्ड है।',
  warnDeep: 'गहरी सीट: लेटने के लिए अच्छी, सीधे बैठने के लिए बैक तकिए दें।',
};

const dict = { en, hi };
let lang = 'en';

export const setLang = (l) => { lang = dict[l] ? l : 'en'; };
export const getLang = () => lang;

export function t(key, vars = {}) {
  const s = dict[lang][key] ?? en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}
