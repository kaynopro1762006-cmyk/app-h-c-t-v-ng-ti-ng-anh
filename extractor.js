/**
 * extractor.js — Smart extraction of English vocabulary from Text, Files (.txt/.csv/.tsv/.json/.md/.docx/.pdf),
 * Images (Multi-provider AI Vision: Gemini / Groq / OpenRouter / OpenAI + Enhanced Browser OCR via Tesseract.js),
 * and Multi-Layer English Dictionary Enrichment (Built-in Core Dict + DictionaryAPI + Wiktionary + MyMemory + AI).
 */
(function (global) {
  'use strict';

  const scriptPromises = new Map();

  const PROVIDER_CONFIG = {
    gemini: {
      label: 'Google Gemini (Miễn phí)',
      defaultModel: 'gemini-2.5-flash'
    },
    groq: {
      label: 'Groq Vision (Miễn phí - Llama 4)',
      defaultModel: 'meta-llama/llama-4-scout-17b-16e-instruct',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions'
    },
    openrouter: {
      label: 'OpenRouter (Hỗ trợ model :free)',
      defaultModel: 'google/gemini-2.0-flash-exp:free',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions'
    },
    openai: {
      label: 'OpenAI (GPT-4o-mini)',
      defaultModel: 'gpt-4o-mini',
      endpoint: 'https://api.openai.com/v1/chat/completions'
    }
  };

  function loadExternalScript(src, checkFn) {
    if (checkFn && checkFn()) return Promise.resolve();
    if (scriptPromises.has(src)) return scriptPromises.get(src);

    const p = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromises.delete(src);
        reject(new Error('Không thể tải thư viện từ CDN: ' + src));
      };
      document.head.appendChild(script);
    });
    scriptPromises.set(src, p);
    return p;
  }

  const POS_MAP = {
    n: 'n', noun: 'n', 'danh từ': 'n', dt: 'n',
    v: 'v', vt: 'v', vi: 'v', verb: 'v', 'động từ': 'v', 'đt': 'v',
    adj: 'adj', a: 'adj', adjective: 'adj', 'tính từ': 'adj', tt: 'adj',
    adv: 'adv', adverb: 'adv', 'trạng từ': 'adv', trt: 'adv',
    phrase: 'phrase', idiom: 'phrase', phr: 'phrase', 'phrasal verb': 'phrase', 'cụm từ': 'phrase', 'thành ngữ': 'phrase',
    prep: 'prep', preposition: 'prep', 'giới từ': 'prep',
    conj: 'conj', conjunction: 'conj', 'liên từ': 'conj',
    pron: 'other', det: 'other', interj: 'other', other: 'other'
  };

  function normalizePos(rawPos) {
    if (!rawPos) return '';
    const key = String(rawPos).toLowerCase().replace(/[().:\s]/g, '');
    const keyWithSpace = String(rawPos).toLowerCase().replace(/[().:]/g, '').trim();
    return POS_MAP[key] || POS_MAP[keyWithSpace] || '';
  }

  function stripHtmlTags(html) {
    if (!html) return '';
    try {
      const doc = new DOMParser().parseFromString(String(html), 'text/html');
      return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (_) {
      return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }

  function extractInlineMeta(englishChunk) {
    let text = String(englishChunk || '').trim();
    let ipa = '';
    let pos = '';

    const ipaSlash = text.match(/\/[^\/\n]{1,60}\//);
    if (ipaSlash) {
      ipa = ipaSlash[0].trim();
      text = (text.slice(0, ipaSlash.index) + ' ' + text.slice(ipaSlash.index + ipaSlash[0].length)).trim();
    } else {
      const ipaBracket = text.match(/\[[^\]\n]{1,60}\]/);
      if (ipaBracket && /[əɛɪɔʊʌæɑːˈˌθðʃʒŋ]/.test(ipaBracket[0])) {
        ipa = ipaBracket[0].trim();
        text = (text.slice(0, ipaBracket.index) + ' ' + text.slice(ipaBracket.index + ipaBracket[0].length)).trim();
      }
    }

    const posParen = text.match(/\((n|v|vt|vi|adj|adv|prep|conj|pron|det|phr|phrase|idiom|noun|verb|adjective|adverb|danh từ|động từ|tính từ|trạng từ)(?:[\s,/]+(?:n|v|adj|adv))?\)/i);
    if (posParen) {
      pos = normalizePos(posParen[1]);
      text = (text.slice(0, posParen.index) + ' ' + text.slice(posParen.index + posParen[0].length)).trim();
    } else {
      const posTrail = text.match(/\s+(n|v|vt|vi|adj|adv|prep|conj)\.?$/i);
      if (posTrail) {
        pos = normalizePos(posTrail[1]);
        text = text.slice(0, posTrail.index).trim();
      }
    }

    text = text.replace(/\s+/g, ' ').replace(/^[\s,;-]+|[\s,;-]+$/g, '').trim();
    return { word: text, ipa, pos };
  }

  function isLikelyHeaderRow(cols) {
    const joined = cols.map((c) => c.toLowerCase().trim()).join('|');
    return /^(?:stt|no|#)?\|?(?:word|term|english|từ vựng|từ tiếng anh|vocabulary)\b/.test(joined) ||
      /\b(?:word|term)\b.*\b(?:meaning|definition|nghĩa)\b/i.test(joined);
  }

  function isLikelyEnglishPhrase(str) {
    const s = String(str || '').trim();
    if (!s || s.length > 65) return false;
    if (/^\d+$/.test(s)) return false;
    if (!/^[A-Za-z][A-Za-z\s'\-./()]{0,63}$/.test(s)) return false;
    const words = s.split(/\s+/);
    return words.length <= 6;
  }

  function cleanLeadingMarkers(line) {
    return line
      .replace(/^\s*(?:\[\s*[xX ]?\s*\]|[-*•●▪▫‣⁃+])\s+/, '')
      .replace(/^\s*\(?\d{1,4}[.)]\s+/, '')
      .trim();
  }

  function parseSegmentedColumns(cols) {
    const cleaned = cols.map((c) => c.trim()).filter((c, i, arr) => !(i === 0 && c === '' && arr.length > 2));
    if (cleaned.length >= 3 && /^\d{1,4}[.)]?$/.test(cleaned[0])) {
      cleaned.shift();
    }
    if (cleaned.length === 0 || isLikelyHeaderRow(cleaned)) return null;

    if (cleaned.length === 1) {
      const meta = extractInlineMeta(cleaned[0]);
      if (isLikelyEnglishPhrase(meta.word)) {
        return { word: meta.word, ipa: meta.ipa, pos: meta.pos, meaning: '', example: '' };
      }
      return null;
    }

    const firstMeta = extractInlineMeta(cleaned[0]);
    if (!firstMeta.word) return null;

    let ipa = firstMeta.ipa;
    let pos = firstMeta.pos;
    let meaning = '';
    let example = '';

    const rest = cleaned.slice(1);
    const meaningParts = [];

    for (let i = 0; i < rest.length; i++) {
      const cell = rest[i];
      if (!cell) continue;
      if (!ipa && /^\/[^/]+\/$/.test(cell)) {
        ipa = cell;
        continue;
      }
      if (!pos && normalizePos(cell) && cell.length <= 15) {
        pos = normalizePos(cell);
        continue;
      }
      if (meaningParts.length === 0) {
        let m = cell;
        const mPos = m.match(/^\((n|v|vt|vi|adj|adv|prep|conj|phrase)\)\s*/i);
        if (mPos && !pos) {
          pos = normalizePos(mPos[1]);
          m = m.slice(mPos[0].length).trim();
        }
        meaningParts.push(m);
      } else if (!example) {
        example = cell;
      }
    }

    meaning = meaningParts.join('; ').trim();
    return { word: firstMeta.word, ipa, pos, meaning, example };
  }

  function parseVocabularyText(rawText) {
    const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
    const results = [];
    const seen = new Map();

    for (let rawLine of lines) {
      let line = rawLine.trim();
      if (!line) continue;
      if (/^[\s|:\-=*_~]+$/.test(line)) continue;
      if (/^(?:page|trang)\s+\d+/i.test(line)) continue;

      line = cleanLeadingMarkers(line);
      if (!line) continue;

      let parsed = null;

      if (line.includes('|')) {
        let cols = line.split('|');
        if (cols[0].trim() === '') cols.shift();
        if (cols.length && cols[cols.length - 1].trim() === '') cols.pop();
        parsed = parseSegmentedColumns(cols);
      } else if (line.includes('\t')) {
        const cols = line.split('\t').map((c) => c.trim()).filter(Boolean);
        parsed = parseSegmentedColumns(cols);
      } else {
        let splitIdx = -1;
        let sepLen = 0;

        const explicitMatch = line.match(/\s*(?:=>|->|—|–|:|=)\s*/);
        const spaceDashMatch = line.match(/\s+-\s+/);
        const tightViDashMatch = line.match(/([A-Za-z/)])-(?=[^\x00-\x7F])/);

        if (explicitMatch && (!spaceDashMatch || explicitMatch.index <= spaceDashMatch.index)) {
          splitIdx = explicitMatch.index;
          sepLen = explicitMatch[0].length;
        } else if (spaceDashMatch) {
          splitIdx = spaceDashMatch.index;
          sepLen = spaceDashMatch[0].length;
        } else if (tightViDashMatch) {
          splitIdx = tightViDashMatch.index + 1;
          sepLen = 1;
        } else {
          const gapMatch = line.match(/\s{2,}/);
          if (gapMatch && gapMatch.index > 0) {
            splitIdx = gapMatch.index;
            sepLen = gapMatch[0].length;
          }
        }

        if (splitIdx > 0) {
          const left = line.slice(0, splitIdx).trim();
          const right = line.slice(splitIdx + sepLen).trim();
          parsed = parseSegmentedColumns([left, right]);
        } else {
          const meta = extractInlineMeta(line);
          if (isLikelyEnglishPhrase(meta.word)) {
            parsed = { word: meta.word, ipa: meta.ipa, pos: meta.pos, meaning: '', example: '' };
          }
        }
      }

      if (!parsed || !parsed.word) continue;
      if (parsed.word.length < 1 || parsed.word.length > 80 || !/[A-Za-z]/.test(parsed.word)) continue;

      const key = parsed.word.toLowerCase().replace(/\s+/g, ' ');
      const prev = seen.get(key);
      if (!prev) {
        seen.set(key, parsed);
        results.push(parsed);
      } else if (!prev.meaning && parsed.meaning) {
        Object.assign(prev, parsed);
      }
    }

    return results;
  }

  // ==================== CSV / TSV PARSER ====================
  function parseCsvRows(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const str = String(text || '').replace(/^\uFEFF/, '');

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inQuotes) {
        if (ch === '"') {
          if (str[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          row.push(field);
          field = '';
        } else if (ch === '\r') {
          if (str[i + 1] === '\n') i++;
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
        } else if (ch === '\n') {
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  function detectCsvDelimiter(text, isTsv) {
    if (isTsv) return '\t';
    const firstLine = String(text || '').split(/\r?\n/)[0] || '';
    const tabs = (firstLine.match(/\t/g) || []).length;
    const semis = (firstLine.match(/;/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
    if (semis > commas) return ';';
    return ',';
  }

  function parseCsvVocabulary(text, isTsv) {
    const delim = detectCsvDelimiter(text, isTsv);
    const rows = parseCsvRows(text, delim);
    const items = [];
    const seen = new Set();

    rows.forEach((cols, idx) => {
      if (!cols || cols.every((c) => !c.trim())) return;
      if (idx === 0 && isLikelyHeaderRow(cols)) return;
      const parsed = parseSegmentedColumns(cols);
      if (parsed && parsed.word && /[A-Za-z]/.test(parsed.word)) {
        const key = parsed.word.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          items.push(parsed);
        }
      }
    });

    return items;
  }

  // ==================== JSON PARSER ====================
  function parseJsonVocabulary(text) {
    const raw = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));
    const list = Array.isArray(raw)
      ? raw
      : (raw.words || raw.items || raw.cards || raw.vocabulary || []);

    if (!Array.isArray(list)) {
      throw new Error('File JSON cần chứa mảng danh sách từ vựng.');
    }

    const items = [];
    list.forEach((obj) => {
      if (!obj || typeof obj !== 'object') return;
      const word = String(obj.word || obj.term || obj.english || obj.front || obj.en || '').trim();
      const meaning = String(obj.meaning || obj.definition || obj.vietnamese || obj.back || obj.vi || obj.translation || '').trim();
      if (!word) return;
      items.push({
        word,
        ipa: String(obj.ipa || obj.phonetic || obj.pronunciation || '').trim(),
        pos: normalizePos(obj.pos || obj.type || obj.partOfSpeech || ''),
        meaning,
        example: String(obj.example || obj.sentence || '').trim()
      });
    });
    return items;
  }

  // ==================== PURE-JS DOCX EXTRACTOR ====================
  async function extractDocxText(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

    let eocdOffset = -1;
    const minSearch = Math.max(0, buf.length - 65557);
    for (let i = buf.length - 22; i >= minSearch; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error('File .docx không hợp lệ (không tìm thấy cấu trúc ZIP).');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder('utf-8');

    let xmlBytes = null;
    let compressionMethod = 0;

    for (let e = 0; e < totalEntries; e++) {
      if (cdOffset + 46 > buf.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;

      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const fnLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);

      const fileName = decoder.decode(buf.subarray(cdOffset + 46, cdOffset + 46 + fnLen));
      cdOffset += 46 + fnLen + extraLen + commentLen;

      if (fileName === 'word/document.xml') {
        if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
          throw new Error('Lỗi đọc header word/document.xml trong file .docx.');
        }
        const localFnLen = view.getUint16(localHeaderOffset + 26, true);
        const localExLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + localFnLen + localExLen;
        xmlBytes = buf.subarray(dataStart, dataStart + compSize);
        compressionMethod = method;
        break;
      }
    }

    if (!xmlBytes) {
      throw new Error('Không tìm thấy nội dung văn bản trong file .docx.');
    }

    let xmlText = '';
    if (compressionMethod === 0) {
      xmlText = decoder.decode(xmlBytes);
    } else if (compressionMethod === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Trình duyệt của bạn chưa hỗ trợ giải nén DecompressionStream cho .docx.');
      }
      const stream = new Blob([xmlBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      xmlText = await new Response(stream).text();
    } else {
      throw new Error('Phương thức nén trong file .docx chưa được hỗ trợ (' + compressionMethod + ').');
    }

    const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
    const body = xmlDoc.getElementsByTagName('w:body')[0] || xmlDoc.documentElement;
    const lines = [];

    function extractParagraphText(pNode) {
      let out = '';
      const walk = (node) => {
        if (node.nodeType !== 1) return;
        const name = node.nodeName;
        if (name === 'w:t' || name === 'w:delText') {
          out += node.textContent || '';
          return;
        }
        if (name === 'w:tab') {
          out += '\t';
          return;
        }
        if (name === 'w:br' || name === 'w:cr') {
          out += '\n';
          return;
        }
        for (let i = 0; i < node.childNodes.length; i++) {
          walk(node.childNodes[i]);
        }
      };
      walk(pNode);
      return out.trim();
    }

    for (let i = 0; i < body.childNodes.length; i++) {
      const child = body.childNodes[i];
      if (child.nodeType !== 1) continue;

      if (child.nodeName === 'w:p') {
        const text = extractParagraphText(child);
        if (text) lines.push(text);
      } else if (child.nodeName === 'w:tbl') {
        const rows = child.getElementsByTagName('w:tr');
        for (let r = 0; r < rows.length; r++) {
          const cells = [];
          for (let c = 0; c < rows[r].childNodes.length; c++) {
            const cellNode = rows[r].childNodes[c];
            if (cellNode.nodeName !== 'w:tc') continue;
            const ps = cellNode.getElementsByTagName('w:p');
            const pTexts = [];
            for (let p = 0; p < ps.length; p++) {
              const t = extractParagraphText(ps[p]);
              if (t) pTexts.push(t);
            }
            cells.push(pTexts.join(' ').trim());
          }
          if (cells.some(Boolean)) {
            lines.push(cells.join('\t'));
          }
        }
      }
    }

    return lines.join('\n');
  }

  // ==================== PDF EXTRACTOR ====================
  async function extractPdfText(file, onProgress) {
    if (onProgress) onProgress('Đang tải trình đọc PDF...');
    await loadExternalScript(
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      () => Boolean(global.pdfjsLib)
    );

    const pdfjsLib = global.pdfjsLib;
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const allLines = [];

    for (let p = 1; p <= pdf.numPages; p++) {
      if (onProgress) onProgress('Đang đọc trang PDF ' + p + '/' + pdf.numPages + '...');
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();

      const lineMap = new Map();
      content.items.forEach((item) => {
        if (!item.str || !item.str.trim()) return;
        const x = item.transform[4];
        const y = Math.round(item.transform[5] / 4) * 4;
        if (!lineMap.has(y)) lineMap.set(y, []);
        lineMap.get(y).push({ x, width: item.width || 0, str: item.str });
      });

      const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
      sortedYs.forEach((y) => {
        const chunks = lineMap.get(y).sort((a, b) => a.x - b.x);
        let lineStr = '';
        let prevEnd = null;
        chunks.forEach((ch) => {
          if (prevEnd !== null) {
            const gap = ch.x - prevEnd;
            if (gap > 16) lineStr += '\t';
            else if (gap > 2 && !lineStr.endsWith(' ')) lineStr += ' ';
          }
          lineStr += ch.str;
          prevEnd = ch.x + ch.width;
        });
        if (lineStr.trim()) allLines.push(lineStr.trim());
      });
    }

    return allLines.join('\n');
  }

  async function extractFromFile(file, onProgress) {
    const name = file.name.toLowerCase();
    if (onProgress) onProgress('Đang đọc ' + file.name + '...');

    if (name.endsWith('.json')) {
      const text = await file.text();
      return { rawText: text, items: parseJsonVocabulary(text) };
    }
    if (name.endsWith('.csv') || name.endsWith('.tsv')) {
      const text = await file.text();
      return { rawText: text, items: parseCsvVocabulary(text, name.endsWith('.tsv')) };
    }
    if (name.endsWith('.docx')) {
      const text = await extractDocxText(file);
      return { rawText: text, items: parseVocabularyText(text) };
    }
    if (name.endsWith('.pdf')) {
      const text = await extractPdfText(file, onProgress);
      return { rawText: text, items: parseVocabularyText(text) };
    }
    const text = await file.text();
    return { rawText: text, items: parseVocabularyText(text) };
  }

  // ==================== CANVAS PREPROCESSING FOR PRINTED OCR ====================
  function preprocessImageForOcr(blob) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        try {
          URL.revokeObjectURL(url);
          const scale = img.width < 1400 ? Math.min(2.2, 1600 / Math.max(1, img.width)) : 1;
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          const imgData = ctx.getImageData(0, 0, w, h);
          const data = imgData.data;

          // Grayscale + histogram percentiles for clean contrast stretching
          const hist = new Uint32Array(256);
          const grays = new Uint8Array(w * h);
          for (let i = 0, p = 0; i < data.length; i += 4, p++) {
            const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
            grays[p] = g;
            hist[g]++;
          }

          const total = w * h;
          let low = 0;
          let high = 255;
          let cum = 0;
          for (let v = 0; v < 256; v++) {
            cum += hist[v];
            if (cum >= total * 0.03) { low = v; break; }
          }
          cum = 0;
          for (let v = 255; v >= 0; v--) {
            cum += hist[v];
            if (cum >= total * 0.05) { high = v; break; }
          }

          const span = Math.max(20, high - low);
          for (let i = 0, p = 0; i < data.length; i += 4, p++) {
            let norm = Math.round(((grays[p] - low) / span) * 255);
            if (norm < 0) norm = 0;
            if (norm > 255) norm = 255;
            // Boost dark ink slightly & whiten background
            if (norm > 205) norm = 255;
            data[i] = norm;
            data[i + 1] = norm;
            data[i + 2] = norm;
          }

          ctx.putImageData(imgData, 0, 0);
          canvas.toBlob((outBlob) => resolve(outBlob || blob), 'image/png');
        } catch (_) {
          resolve(blob);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(blob);
      };
      img.src = url;
    });
  }

  // ==================== AI VISION (GEMINI / GROQ / OPENROUTER / OPENAI) ====================
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve({
          base64: comma >= 0 ? res.slice(comma + 1) : res,
          dataUrl: res
        });
      };
      reader.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh.'));
      reader.readAsDataURL(blob);
    });
  }

  function parseAiJsonArray(rawText) {
    let cleaned = String(rawText || '').trim();
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      cleaned = cleaned.slice(firstBracket, lastBracket + 1);
    }
    const arr = JSON.parse(cleaned);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((x) => ({
        word: String(x.word || '').trim(),
        ipa: String(x.ipa || '').trim(),
        pos: normalizePos(x.pos || ''),
        meaning: String(x.meaning || '').trim(),
        example: String(x.example || '').trim()
      }))
      .filter((x) => x.word);
  }

  const VISION_PROMPT =
    'You are an expert English-Vietnamese vocabulary extractor. ' +
    'Carefully read EVERY English vocabulary entry in this image (including handwritten notes, multi-column pages: read left column top-to-bottom then right column top-to-bottom). ' +
    'Ignore desk/keyboard backgrounds, page margins, and crossed-out/scribbled-out words. ' +
    'Fix minor handwriting/spelling ambiguities in English words using standard English spelling (e.g. if handwritten looks like "neibour" or "disciptine", output "neighbour", "discipline"). ' +
    'For EVERY entry, return ALL 5 fields accurately: ' +
    '- "word": standard English word or phrase ' +
    '- "ipa": accurate IPA phonetic transcription in slashes like "/rɪˈdjuːs/" ' +
    '- "pos": strictly one of "n", "v", "adj", "adv", "phrase", "prep", "conj", "other" ' +
    '- "meaning": accurate, natural Vietnamese meaning (expand Vietnamese shorthand like "gđ" -> "gia đình", "tg" -> "thời gian", "con 1" -> "con một"; if the image has English only, translate accurately into Vietnamese) ' +
    '- "example": one short, natural, clear English example sentence using that word/phrase. ' +
    'Return ONLY a valid JSON array of objects, with no extra text.';

  function getGeminiEndpoint(model, apiKey) {
    const useModel = model || PROVIDER_CONFIG.gemini.defaultModel;
    const isExpressVertexKey = /^AQ\./.test(String(apiKey || '').trim());
    if (isExpressVertexKey) {
      return (
        'https://aiplatform.googleapis.com/v1/publishers/google/models/' +
        encodeURIComponent(useModel) +
        ':generateContent?key=' +
        encodeURIComponent(apiKey)
      );
    }
    return (
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(useModel) +
      ':generateContent?key=' +
      encodeURIComponent(apiKey)
    );
  }

  function parseAiJsonValue(rawText) {
    let cleaned = String(rawText || '').trim();
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const firstObj = cleaned.indexOf('{');
    const firstArr = cleaned.indexOf('[');
    let start = -1;
    let end = -1;
    if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
      start = firstObj;
      end = cleaned.lastIndexOf('}');
    } else if (firstArr !== -1) {
      start = firstArr;
      end = cleaned.lastIndexOf(']');
    }
    if (start !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
    return JSON.parse(cleaned);
  }

  function extractGeminiAnswerText(data) {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts) || !parts.length) return '{}';
    const nonThought = parts.filter((p) => !p.thought && typeof p.text === 'string' && p.text.trim());
    const chosen = nonThought.length ? nonThought[nonThought.length - 1] : parts[parts.length - 1];
    return (chosen && chosen.text) || '{}';
  }

  function extractGeminiGrounding(data) {
    const gm = data?.candidates?.[0]?.groundingMetadata;
    if (!gm) return { webSearchQueries: [], webSources: [] };
    const queries = Array.isArray(gm.webSearchQueries) ? gm.webSearchQueries.filter(Boolean) : [];
    const seen = new Set();
    const sources = [];
    const chunks = Array.isArray(gm.groundingChunks) ? gm.groundingChunks : [];
    chunks.forEach((ch) => {
      const uri = ch?.web?.uri;
      const title = ch?.web?.title || uri;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title: String(title), uri: String(uri) });
      }
    });
    return { webSearchQueries: queries, webSources: sources.slice(0, 6) };
  }

  async function fetchWebWordEvidence(wordText) {
    const clean = String(wordText || '').trim();
    if (!clean) return { summary: '', sources: [] };
    const encoded = encodeURIComponent(clean);
    const slug = encodeURIComponent(clean.toLowerCase().replace(/\s+/g, '-'));
    const sources = [
      { title: 'Cambridge Dictionary: ' + clean, uri: 'https://dictionary.cambridge.org/dictionary/english/' + slug },
      { title: 'Oxford Learner\'s: ' + clean, uri: 'https://www.oxfordlearnersdictionaries.com/definition/english/' + slug }
    ];
    let summary = '';
    try {
      const resp = await fetchWithTimeout('https://api.dictionaryapi.dev/api/v2/entries/en/' + encoded, {}, 5000);
      if (resp.ok) {
        const arr = await resp.json();
        const entry = Array.isArray(arr) ? arr[0] : null;
        if (entry && Array.isArray(entry.meanings)) {
          const snippets = [];
          entry.meanings.slice(0, 2).forEach((m) => {
            const def = m.definitions && m.definitions[0];
            if (def && def.definition) {
              snippets.push('(' + (m.partOfSpeech || '') + ') ' + def.definition + (def.example ? ' Ex: ' + def.example : ''));
            }
          });
          if (snippets.length) summary = snippets.join(' | ');
        }
      }
    } catch (_) {}
    return { summary, sources };
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs || 18000) : null;
    try {
      const opts = Object.assign({}, options || {});
      if (controller) opts.signal = controller.signal;
      return await fetch(url, opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function callFreePublicAiJson(prompt, temperature, preferSearch, timeoutMs) {
    const raceTimeout = Number(timeoutMs) || 8500;
    const tempVal = typeof temperature === 'number' ? temperature : 0.3;
    const seedVal = Math.floor(Math.random() * 100000);
    const sysMsg = 'You are an expert English language teacher. Reply ONLY with raw valid JSON (no markdown fences, no extra prose).';

    const endpoints = [
      {
        url: 'https://text.pollinations.ai/openai',
        label: 'AI Miễn phí',
        body: {
          model: 'openai',
          temperature: tempVal,
          seed: seedVal,
          private: true,
          messages: [
            { role: 'system', content: sysMsg },
            { role: 'user', content: prompt }
          ]
        }
      },
      {
        url: 'https://text.pollinations.ai/',
        label: 'AI Miễn phí',
        body: {
          model: 'openai',
          private: true,
          messages: [
            { role: 'system', content: 'Return ONLY valid raw JSON.' },
            { role: 'user', content: prompt }
          ]
        }
      },
      {
        url: 'https://text.pollinations.ai/openai',
        label: 'AI Miễn phí',
        body: {
          model: 'mistral',
          temperature: tempVal,
          seed: seedVal + 7,
          private: true,
          messages: [
            { role: 'system', content: sysMsg },
            { role: 'user', content: prompt }
          ]
        }
      }
    ];

    const controllers = endpoints.map(() => (typeof AbortController !== 'undefined' ? new AbortController() : null));
    const abortOthers = (winnerIdx) => {
      controllers.forEach((ctrl, idx) => {
        if (idx !== winnerIdx && ctrl) {
          try { ctrl.abort(); } catch (_) {}
        }
      });
    };

    const runAttempt = async (ep, idx) => {
      const ctrl = controllers[idx];
      const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, raceTimeout) : null;
      try {
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ep.body)
        };
        if (ctrl) opts.signal = ctrl.signal;
        const resp = await fetch(ep.url, opts);
        if (!resp.ok) throw new Error('Free AI HTTP ' + resp.status);
        const rawBody = await resp.text();
        let content = rawBody;
        try {
          const parsedWrap = JSON.parse(rawBody);
          if (parsedWrap && parsedWrap.error) {
            throw new Error(typeof parsedWrap.error === 'string' ? parsedWrap.error : (parsedWrap.error.message || 'Free AI error'));
          }
          if (parsedWrap && parsedWrap.choices && parsedWrap.choices[0] && parsedWrap.choices[0].message) {
            content = parsedWrap.choices[0].message.content || '';
          } else if (parsedWrap && typeof parsedWrap === 'object') {
            return {
              idx,
              result: {
                data: parsedWrap,
                webSearchUsed: false,
                thinkingUsed: true,
                engineLabel: ep.label,
                webSearchQueries: [],
                webSources: []
              }
            };
          }
        } catch (wrapErr) {
          if (wrapErr && /Free AI error/.test(wrapErr.message || '')) throw wrapErr;
        }

        const jsonVal = parseAiJsonValue(content);
        if (!jsonVal || (typeof jsonVal === 'object' && !Array.isArray(jsonVal) && jsonVal.error)) {
          throw new Error('Free AI returned invalid payload');
        }
        return {
          idx,
          result: {
            data: jsonVal,
            webSearchUsed: false,
            thinkingUsed: true,
            engineLabel: ep.label,
            webSearchQueries: [],
            webSources: []
          }
        };
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    // Race all fast endpoints in parallel: first valid JSON response wins immediately!
    return new Promise((resolve, reject) => {
      let settled = false;
      let remaining = endpoints.length;
      let lastErr = null;

      endpoints.forEach((ep, idx) => {
        runAttempt(ep, idx)
          .then((win) => {
            if (settled) return;
            settled = true;
            abortOthers(win.idx);
            resolve(win.result);
          })
          .catch((err) => {
            lastErr = err;
            remaining -= 1;
            if (!settled && remaining <= 0) {
              reject(lastErr || new Error('Không kết nối được AI miễn phí lúc này.'));
            }
          });
      });
    });
  }

  async function callAiTextJsonDetailed(prompt, opts) {
    const settings = global.VocabStorage.getSettings();
    const provider = (opts && opts.provider) || settings.aiProvider || 'gemini';
    const apiKey = (opts && opts.apiKey) || settings.aiApiKey || settings.geminiApiKey || '';
    const model = (opts && opts.model) || settings.aiModel || settings.geminiModel || '';
    const temperature = (opts && typeof opts.temperature === 'number') ? opts.temperature : 0.4;
    const useWebSearch = Boolean(opts && opts.useWebSearch);
    const useThinking = Boolean(opts && opts.useThinking);
    const allowFreeFallback = !opts || opts.allowFreeFallback !== false;
    const timeoutMs = (opts && Number(opts.timeoutMs)) || 0;

    // If no personal API key is configured, automatically use Free Zero-Key AI!
    if (!apiKey) {
      if (allowFreeFallback) {
        return callFreePublicAiJson(prompt, temperature, useWebSearch, timeoutMs);
      }
      throw new Error('Chưa nhập API Key AI. Hãy vào Cài đặt để dán Gemini / Groq API Key.');
    }

    try {
      if (provider === 'gemini') {
        const endpoint = getGeminiEndpoint(model, apiKey);

        const doGeminiFetch = async (withSearch, withThinking) => {
          const genConfig = { temperature };
          if (!withSearch) {
            genConfig.responseMimeType = 'application/json';
          }
          if (withThinking) {
            genConfig.thinkingConfig = { thinkingBudget: 512 };
          }
          const payload = {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: genConfig
          };
          if (withSearch) {
            payload.tools = [{ googleSearch: {} }];
          }
          return fetchWithTimeout(
            endpoint,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            },
            22000
          );
        };

        let usedWebSearch = useWebSearch;
        let usedThinking = useThinking;
        let resp = await doGeminiFetch(usedWebSearch, usedThinking);

        if (!resp.ok && (resp.status === 400 || resp.status === 403) && (usedWebSearch || usedThinking)) {
          usedWebSearch = false;
          usedThinking = false;
          resp = await doGeminiFetch(false, false);
        }

        if (!resp.ok) {
          const errBody = await resp.text();
          throw new Error('Lỗi Gemini API (' + resp.status + '): ' + errBody.slice(0, 220));
        }
        const data = await resp.json();
        const rawText = extractGeminiAnswerText(data);
        const grounding = extractGeminiGrounding(data);
        try {
          return {
            data: parseAiJsonValue(rawText),
            webSearchUsed: usedWebSearch && (grounding.webSearchQueries.length > 0 || grounding.webSources.length > 0),
            thinkingUsed: usedThinking,
            engineLabel: usedWebSearch ? 'Gemini AI + Web' : 'Gemini AI',
            webSearchQueries: grounding.webSearchQueries,
            webSources: grounding.webSources
          };
        } catch (parseErr) {
          if (usedWebSearch || usedThinking) {
            const retryResp = await doGeminiFetch(false, false);
            if (retryResp.ok) {
              const retryData = await retryResp.json();
              return {
                data: parseAiJsonValue(extractGeminiAnswerText(retryData)),
                webSearchUsed: false,
                thinkingUsed: false,
                engineLabel: 'Gemini AI',
                webSearchQueries: grounding.webSearchQueries,
                webSources: grounding.webSources
              };
            }
          }
          throw parseErr;
        }
      }

      const cfg = PROVIDER_CONFIG[provider] || PROVIDER_CONFIG.openai;
      const useModel = model || cfg.defaultModel;
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      };
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = global.location ? global.location.origin : 'http://localhost';
        headers['X-Title'] = 'OpenVocab';
      }

      const resp = await fetchWithTimeout(
        cfg.endpoint,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: useModel,
            temperature,
            messages: [{ role: 'user', content: prompt }]
          })
        },
        22000
      );
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error('Lỗi ' + cfg.label + ' (' + resp.status + '): ' + errBody.slice(0, 220));
      }
      const data = await resp.json();
      const rawText = data?.choices?.[0]?.message?.content || '{}';
      return {
        data: parseAiJsonValue(rawText),
        webSearchUsed: false,
        thinkingUsed: true,
        engineLabel: cfg.label,
        webSearchQueries: [],
        webSources: []
      };
    } catch (primaryErr) {
      if (allowFreeFallback) {
        try {
          return await callFreePublicAiJson(prompt, temperature, useWebSearch);
        } catch (_) {}
      }
      throw primaryErr;
    }
  }

  async function callAiTextJson(prompt, opts) {
    const detailed = await callAiTextJsonDetailed(prompt, opts);
    return detailed.data;
  }

  async function callAiVisionProvider(blob, provider, apiKey, model) {
    const { base64, dataUrl } = await blobToBase64(blob);
    const mimeType = blob.type || 'image/jpeg';

    if (provider === 'gemini') {
      const endpoint = getGeminiEndpoint(model, apiKey);

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: VISION_PROMPT },
                { inline_data: { mime_type: mimeType, data: base64 } }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error('Lỗi Gemini API (' + resp.status + '): ' + errBody.slice(0, 220));
      }

      const data = await resp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      return parseAiJsonArray(rawText);
    }

    // OpenAI-compatible Vision (Groq / OpenRouter / OpenAI)
    const cfg = PROVIDER_CONFIG[provider] || PROVIDER_CONFIG.openai;
    const useModel = model || cfg.defaultModel;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    };
    if (provider === 'openrouter') {
      headers['HTTP-Referer'] = global.location ? global.location.origin : 'http://localhost';
      headers['X-Title'] = 'OpenVocab';
    }

    const resp = await fetch(cfg.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: useModel,
        temperature: 0.1,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_PROMPT },
              { type: 'image_url', image_url: { url: dataUrl } }
            ]
          }
        ]
      })
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error('Lỗi ' + cfg.label + ' (' + resp.status + '): ' + errBody.slice(0, 220));
    }

    const data = await resp.json();
    const rawText = data?.choices?.[0]?.message?.content || '[]';
    return parseAiJsonArray(rawText);
  }

  async function callAiTextStandardize(items, provider, apiKey, model) {
    const prompt =
      'Standardize and enrich this English-Vietnamese vocabulary list. ' +
      'For each item: correct any English spelling/OCR errors in "word" (keep the intended word), ' +
      'provide accurate "ipa" (/.../), "pos" ("n"|"v"|"adj"|"adv"|"phrase"|"prep"|"conj"|"other"), ' +
      'accurate concise Vietnamese "meaning" (keep/refine user meaning if valid, or translate if empty), ' +
      'and a short natural English "example" sentence. ' +
      'Return ONLY a JSON array matching the input order with keys: word, ipa, pos, meaning, example.\n\nInput:\n' +
      JSON.stringify(items.map((x) => ({
        word: x.word,
        ipa: x.ipa || '',
        pos: x.pos || '',
        meaning: x.meaning || '',
        example: x.example || ''
      })));

    if (provider === 'gemini') {
      const endpoint = getGeminiEndpoint(model, apiKey);

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
        })
      });
      if (!resp.ok) throw new Error('Lỗi Gemini (' + resp.status + ')');
      const data = await resp.json();
      return parseAiJsonArray(data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]');
    }

    const cfg = PROVIDER_CONFIG[provider] || PROVIDER_CONFIG.openai;
    const useModel = model || cfg.defaultModel;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    };
    const resp = await fetch(cfg.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: useModel,
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!resp.ok) throw new Error('Lỗi API (' + resp.status + ')');
    const data = await resp.json();
    return parseAiJsonArray(data?.choices?.[0]?.message?.content || '[]');
  }

  async function extractImages(files, options, onProgress) {
    const mode = (options && options.mode) || 'ai_vision';
    const settings = global.VocabStorage.getSettings();
    const apiKey = (options && options.apiKey) || settings.aiApiKey || settings.geminiApiKey || '';
    const provider = (options && options.provider) || settings.aiProvider || 'gemini';
    const model = (options && options.model) || settings.aiModel || settings.geminiModel || '';

    if (mode === 'ai_vision' || mode === 'gemini_vision') {
      if (!apiKey) {
        throw new Error(
          'Chưa có API Key cho AI Vision. Hãy dán API Key miễn phí (Gemini hoặc Groq) ngay ở khung phía trên để quét ảnh viết tay chuẩn xác.'
        );
      }

      const allItems = [];
      const rawChunks = [];
      for (let i = 0; i < files.length; i++) {
        if (onProgress) {
          onProgress({
            statusText: 'AI Vision (' + (PROVIDER_CONFIG[provider]?.label || provider) + ') đang đọc ảnh ' + (i + 1) + '/' + files.length + '...',
            pct: Math.round(((i + 0.35) / files.length) * 100)
          });
        }
        const parsedList = await callAiVisionProvider(files[i], provider, apiKey, model);
        allItems.push(...parsedList);
        rawChunks.push(
          parsedList
            .map((x) => [x.word, x.ipa, x.pos ? '(' + x.pos + ')' : '', '- ' + x.meaning].filter(Boolean).join(' '))
            .join('\n')
        );
      }
      if (onProgress) onProgress({ statusText: 'AI Vision đã trích xuất xong!', pct: 100 });
      return { rawText: rawChunks.join('\n'), items: allItems, lowQualityWarning: false };
    }

    // Tesseract OCR with Canvas preprocessing
    if (onProgress) onProgress({ statusText: 'Đang tối ưu độ nét ảnh & tải bộ OCR...', pct: 8 });
    await loadExternalScript(
      'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
      () => Boolean(global.Tesseract)
    );

    const lang = mode === 'tesseract_eng' ? 'eng' : 'eng+vie';
    let worker = null;

    try {
      worker = await global.Tesseract.createWorker(lang, 1, {
        logger: (m) => {
          if (!onProgress) return;
          if (m.status === 'recognizing text') {
            onProgress({
              statusText: 'Đang quét chữ in trong ảnh...',
              pct: Math.max(18, Math.round((m.progress || 0) * 100))
            });
          } else if (m.status) {
            onProgress({
              statusText: 'Đang nạp gói ngôn ngữ OCR (' + lang + ')...',
              pct: 14
            });
          }
        }
      });

      const rawChunks = [];
      let totalConfidence = 0;
      for (let i = 0; i < files.length; i++) {
        if (onProgress) {
          onProgress({
            statusText: 'Đang xử lý ảnh ' + (i + 1) + '/' + files.length + '...',
            pct: Math.round((i / files.length) * 100)
          });
        }
        const cleanedBlob = await preprocessImageForOcr(files[i]);
        const ret = await worker.recognize(cleanedBlob);
        if (ret && ret.data) {
          if (ret.data.text) rawChunks.push(ret.data.text);
          totalConfidence += Number(ret.data.confidence || 0);
        }
      }

      const avgConf = files.length ? totalConfidence / files.length : 0;
      const rawText = rawChunks.join('\n').trim();
      const items = parseVocabularyText(rawText);

      // Detect handwriting / messy 2-column gibberish
      const weirdRatio = items.length
        ? items.filter((it) => /[^A-Za-z\s'\-./()]/.test(it.word) || it.word.length <= 2).length / items.length
        : 1;
      const lowQualityWarning = avgConf < 62 || weirdRatio > 0.35 || items.length === 0;

      if (onProgress) onProgress({ statusText: 'Hoàn tất quét ảnh OCR!', pct: 100 });
      return { rawText, items, lowQualityWarning, confidence: Math.round(avgConf) };
    } catch (err) {
      if (global.location && global.location.protocol === 'file:') {
        throw new Error(
          'Trình duyệt chặn Web Worker OCR khi mở bằng file://. Hãy chạy qua chay-web.bat hoặc dùng chế độ AI Vision.'
        );
      }
      throw err;
    } finally {
      if (worker) {
        try { await worker.terminate(); } catch (_) {}
      }
    }
  }

  // ==================== MULTI-LAYER ENRICHMENT (LOCAL CORE + DICTIONARYAPI + WIKTIONARY + MYMEMORY + AI) ====================
  async function fetchWiktionaryInfo(cleanWord) {
    try {
      const url = 'https://en.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(cleanWord.replace(/\s+/g, '_'));
      const resp = await fetch(url);
      if (!resp.ok) return {};
      const data = await resp.json();
      const enEntries = data && data.en;
      if (!Array.isArray(enEntries) || !enEntries.length) return {};

      const first = enEntries[0];
      const out = {};
      if (first.partOfSpeech) out.pos = normalizePos(first.partOfSpeech);
      if (Array.isArray(first.definitions)) {
        for (const def of first.definitions) {
          if (Array.isArray(def.examples) && def.examples.length) {
            const ex = stripHtmlTags(def.examples[0]);
            if (ex && ex.length <= 160) {
              out.example = ex;
              break;
            }
          }
        }
      }
      return out;
    } catch (_) {
      return {};
    }
  }

  async function fetchDatamuseSpelling(wordText) {
    if (!wordText || /\s/.test(wordText) || wordText.length < 4) return null;
    try {
      const resp = await fetch('https://api.datamuse.com/sug?s=' + encodeURIComponent(wordText) + '&max=1');
      if (!resp.ok) return null;
      const arr = await resp.json();
      if (Array.isArray(arr) && arr[0] && arr[0].word) {
        return arr[0].word;
      }
    } catch (_) {}
    return null;
  }

  async function enrichWord(wordText, opts) {
    let clean = String(wordText || '').trim().replace(/\s+/g, ' ');
    if (!clean) return {};
    const options = opts || {};
    const result = {};

    // Layer 1: Built-in Core English Dictionary (handles phrases + common words instantaneously)
    if (global.VocabDictionary) {
      const local = global.VocabDictionary.lookupLocal(clean);
      if (local) {
        result.ipa = local.ipa;
        result.pos = local.pos;
        result.example = local.example;
        if (options.needMeaning) result.meaning = local.meaning;
      }
    }

    // Layer 2: DictionaryAPI (IPA, POS, Audio, Example)
    if (!result.ipa || !result.example || !result.audioUrl) {
      let dictResp = null;
      try {
        dictResp = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(clean));
        if (!dictResp.ok && !/\s/.test(clean)) {
          // Try local fuzzy correction or Datamuse correction if typo
          const localFix = global.VocabDictionary && global.VocabDictionary.suggestLocalCorrection(clean);
          const candidate = localFix ? localFix.word : await fetchDatamuseSpelling(clean);
          if (candidate && candidate.toLowerCase() !== clean.toLowerCase()) {
            const retryResp = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(candidate));
            if (retryResp.ok) {
              dictResp = retryResp;
              clean = candidate;
              result.correctedWord = candidate;
              if (localFix && localFix.entry) {
                result.ipa = result.ipa || localFix.entry.ipa;
                result.pos = result.pos || localFix.entry.pos;
                result.example = result.example || localFix.entry.example;
                if (options.needMeaning && !result.meaning) result.meaning = localFix.entry.meaning;
              }
            }
          }
        }

        if (dictResp && dictResp.ok) {
          const data = await dictResp.json();
          const entry = Array.isArray(data) ? data[0] : null;
          if (entry) {
            if (!result.ipa) {
              if (entry.phonetic) result.ipa = entry.phonetic;
              else if (Array.isArray(entry.phonetics)) {
                const pWithText = entry.phonetics.find((p) => p.text);
                if (pWithText) result.ipa = pWithText.text;
              }
            }
            if (!result.audioUrl && Array.isArray(entry.phonetics)) {
              const pWithAudio = entry.phonetics.find((p) => p.audio);
              if (pWithAudio) result.audioUrl = pWithAudio.audio;
            }
            if (Array.isArray(entry.meanings) && entry.meanings.length) {
              const m0 = entry.meanings[0];
              if (!result.pos) result.pos = normalizePos(m0.partOfSpeech || '');
              if (!result.example) {
                for (const m of entry.meanings) {
                  const dWithEx = (m.definitions || []).find((d) => d.example);
                  if (dWithEx) {
                    result.example = dWithEx.example;
                    break;
                  }
                }
              }
            }
          }
        }
      } catch (_) {}
    }

    // Layer 3: Wiktionary fallback for missing POS or Example (also supports phrases!)
    if (!result.example || !result.pos) {
      const wik = await fetchWiktionaryInfo(clean);
      if (!result.pos && wik.pos) result.pos = wik.pos;
      if (!result.example && wik.example) result.example = wik.example;
    }

    // Layer 4: MyMemory EN->VI fallback if meaning is still needed
    if (options.needMeaning && !result.meaning) {
      try {
        const transResp = await fetch(
          'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=en|vi'
        );
        if (transResp.ok) {
          const tData = await transResp.json();
          const translated = tData?.responseData?.translatedText;
          if (translated && translated.toLowerCase() !== clean.toLowerCase()) {
            result.meaning = translated.trim();
          }
        }
      } catch (_) {}
    }

    return result;
  }

  async function enrichBatch(items, onItemDone) {
    if (!items || !items.length) return;
    const settings = global.VocabStorage.getSettings();
    const apiKey = settings.aiApiKey || settings.geminiApiKey || '';
    const provider = settings.aiProvider || 'gemini';
    const model = settings.aiModel || settings.geminiModel || '';

    // If user configured an AI Key, standardize & enrich entire batch accurately in chunks of 25
    if (apiKey) {
      const chunkSize = 25;
      for (let start = 0; start < items.length; start += chunkSize) {
        const slice = items.slice(start, start + chunkSize);
        try {
          const enriched = await callAiTextStandardize(slice, provider, apiKey, model);
          for (let j = 0; j < slice.length; j++) {
            const target = slice[j];
            const aiItem = enriched[j];
            if (aiItem) {
              if (aiItem.word) target.word = aiItem.word;
              if (aiItem.ipa) target.ipa = aiItem.ipa;
              if (aiItem.pos) target.pos = aiItem.pos;
              if (aiItem.meaning) target.meaning = aiItem.meaning;
              if (aiItem.example) target.example = aiItem.example;
            }
            if (onItemDone) onItemDone(start + j, target);
          }
        } catch (err) {
          console.warn('AI batch enrich fallback to standard dictionary:', err);
          // Fallback to dictionary loop for this slice
          await enrichBatchDictionaryOnly(slice, (idx, item) => {
            if (onItemDone) onItemDone(start + idx, item);
          });
        }
      }
      return;
    }

    await enrichBatchDictionaryOnly(items, onItemDone);
  }

  async function enrichBatchDictionaryOnly(items, onItemDone) {
    const concurrency = 3;
    let index = 0;

    async function worker() {
      while (index < items.length) {
        const i = index++;
        const item = items[i];
        const needMeaning = !item.meaning || !item.meaning.trim();
        const needAny = !item.ipa || !item.pos || !item.example || needMeaning;
        if (!needAny) {
          if (onItemDone) onItemDone(i, item);
          continue;
        }

        const info = await enrichWord(item.word, { needMeaning });
        if (info.correctedWord) item.word = info.correctedWord;
        if (!item.ipa && info.ipa) item.ipa = info.ipa;
        if (!item.pos && info.pos) item.pos = info.pos;
        if (!item.example && info.example) item.example = info.example;
        if (!item.audioUrl && info.audioUrl) item.audioUrl = info.audioUrl;
        if (needMeaning && info.meaning) item.meaning = info.meaning;
        if (onItemDone) onItemDone(i, item);
      }
    }

    const workers = [];
    for (let w = 0; w < Math.min(concurrency, items.length); w++) {
      workers.push(worker());
    }
    await Promise.all(workers);
  }

  const translationCache = new Map();

  async function translateEnToVi(text) {
    const raw = String(text || '').trim();
    if (!raw) return '';
    const cacheKey = raw.toLowerCase();
    if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);

    const clean = raw.replace(/_{3,}/g, '___');

    // Layer 1: Google Translate GTX (fast, natural Vietnamese sentences)
    try {
      const gUrl =
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=' +
        encodeURIComponent(clean);
      const resp = await fetchWithTimeout(gUrl, {}, 5500);
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const joined = data[0]
            .map((seg) => (Array.isArray(seg) && seg[0] ? seg[0] : ''))
            .join('')
            .trim();
          if (joined && joined.toLowerCase() !== clean.toLowerCase()) {
            translationCache.set(cacheKey, joined);
            return joined;
          }
        }
      }
    } catch (_) {}

    // Layer 2: MyMemory EN -> VI
    try {
      const mUrl = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=en|vi';
      const resp2 = await fetchWithTimeout(mUrl, {}, 6500);
      if (resp2.ok) {
        const tData = await resp2.json();
        const translated = String(tData?.responseData?.translatedText || '').trim();
        if (translated && translated.toLowerCase() !== clean.toLowerCase() && !/^MYMEMORY WARNING/i.test(translated)) {
          translationCache.set(cacheKey, translated);
          return translated;
        }
      }
    } catch (_) {}

    // Layer 3: AI fallback (personal key or built-in free AI)
    try {
      const aiRes = await callAiTextJson(
        'Translate this English sentence into concise, natural Vietnamese. Return ONLY raw JSON {"vi":"..."}:\n' + clean,
        { temperature: 0.1, timeoutMs: 9000 }
      );
      const vi = String((aiRes && (aiRes.vi || aiRes.translation || aiRes.meaning)) || '').trim();
      if (vi) {
        translationCache.set(cacheKey, vi);
        return vi;
      }
    } catch (_) {}

    throw new Error('Không dịch được câu lúc này.');
  }

  global.VocabExtractor = {
    PROVIDER_CONFIG,
    parseVocabularyText,
    extractFromFile,
    extractImages,
    enrichWord,
    enrichBatch,
    normalizePos,
    callAiTextJson,
    callAiTextJsonDetailed,
    fetchWebWordEvidence,
    translateEnToVi
  };
})(window);
