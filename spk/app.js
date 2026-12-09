
    /* ====== Krokování (Wizard) ====== */
    function goToStep(step) {
      document.getElementById('step-1').classList.add('d-none');
      document.getElementById('step-2').classList.add('d-none');
      document.getElementById('step-3').classList.add('d-none');
      
      document.getElementById('pill-1').classList.remove('active');
      document.getElementById('pill-2').classList.remove('active');
      document.getElementById('pill-3').classList.remove('active');

      document.getElementById('step-' + step).classList.remove('d-none');
      document.getElementById('pill-' + step).classList.add('active');
      
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ====== Generování HTML pro 12 splátek ====== */
    let visibleSplatky = 3;
    const maxSplatky = 12;
    const manualDates = new Set();
    let salutationIdentity = null;

    /* ====== Automatické načtení pokynů ze splátkového kalendáře PDF ====== */
    function normalizePdfLine(value) {
      return String(value || '')
        .replace(/\u00a0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function escapePdfStatus(value) {
      return String(value ?? '').replace(/[&<>"']/g, function(ch) {
        return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[ch];
      });
    }

    function groupPdfTextItems(items) {
      const rows = [];

      items.forEach(function(item) {
        const text = normalizePdfLine(item.str);
        if (!text || !item.transform) return;

        const x = Number(item.transform[4]) || 0;
        const y = Number(item.transform[5]) || 0;
        let row = rows.find(function(candidate) { return Math.abs(candidate.y - y) <= 2.2; });
        if (!row) {
          row = { y: y, items: [] };
          rows.push(row);
        }
        row.items.push({ x: x, text: text });
      });

      return rows
        .sort(function(a, b) { return b.y - a.y; })
        .map(function(row) {
          return row.items
            .sort(function(a, b) { return a.x - b.x; })
            .map(function(item) { return item.text; })
            .join(' ');
        })
        .map(normalizePdfLine)
        .filter(Boolean);
    }

    async function extractPdfLines(file) {
      await ensurePdfJs();
      if (!window.pdfjsLib) {
        throw new Error('Knihovna pro čtení PDF se nepodařila načíst. Zkontrolujte připojení k internetu a zkuste to znovu.');
      }

      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

      const data = new Uint8Array(await file.arrayBuffer());
      const pdf = await window.pdfjsLib.getDocument({ data: data, isEvalSupported: false }).promise;
      const lines = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        lines.push.apply(lines, groupPdfTextItems(content.items));
      }

      await pdf.destroy();
      return lines;
    }

    /* ====== OCR fallback pro obrazové / naskenované PDF z FINANCÍ ====== */
    let tesseractLoading;
    function ensureTesseract() {
      if (window.Tesseract) return Promise.resolve();
      if (tesseractLoading) return tesseractLoading;

      tesseractLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const timeout = setTimeout(() => {
          script.remove();
          tesseractLoading = null;
          reject(new Error('OCR čtečku se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.'));
        }, 20000);
        script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
        script.onload = () => { clearTimeout(timeout); resolve(); };
        script.onerror = () => {
          clearTimeout(timeout);
          tesseractLoading = null;
          script.remove();
          reject(new Error('OCR čtečku se nepodařilo načíst. Zkontrolujte připojení k internetu.'));
        };
        document.head.appendChild(script);
      });
      return tesseractLoading;
    }

    function cleanOcrText(value) {
      return String(value || '')
        .replace(/\u00a0/g, ' ')
        .replace(/[|]/g, ' ')
        .replace(/[‐‑‒–—]/g, '-')
        .replace(/[ \t]+/g, ' ')
        .replace(/\r/g, '')
        .trim();
    }

    async function extractPdfTextByOcr(file) {
      await ensurePdfJs();
      await ensureTesseract();
      if (!window.pdfjsLib || !window.Tesseract) {
        throw new Error('Podpora OCR se nepodařila načíst.');
      }

      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
      let worker;
      const pages = [];

      try {
        worker = await window.Tesseract.createWorker('ces+eng', 1, {
          logger: message => {
            if (!message || message.status !== 'recognizing text') return;
            const percent = Math.max(0, Math.min(100, Math.round((message.progress || 0) * 100)));
            showPdfImportStatus('info', 'Čtu obrazové PDF pomocí OCR…', [
              'Rozpoznávám text: ' + percent + ' %.',
              'PDF zůstává ve Vašem prohlížeči; zpracování může trvat několik desítek sekund.'
            ]);
          }
        });
        await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' });

        // Pro rozpis splátek stačí první dvě strany; současné firemní formuláře mají právě 2 strany.
        const pageCount = Math.min(pdf.numPages, 2);
        for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
          showPdfImportStatus('info', 'Čtu obrazové PDF pomocí OCR…', [
            'Zpracovávám stranu ' + pageNumber + ' z ' + pageCount + '.',
            'První OCR načtení může být pomalejší, protože se načítá český jazykový model.'
          ]);
          const page = await pdf.getPage(pageNumber);
          const viewport = page.getViewport({ scale: 2.2 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d', { willReadFrequently: true });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: context, viewport: viewport }).promise;
          const result = await worker.recognize(canvas);
          pages.push(cleanOcrText(result && result.data ? result.data.text : ''));
          canvas.width = 1;
          canvas.height = 1;
        }
      } finally {
        if (worker) await worker.terminate();
        await pdf.destroy();
      }

      return pages.join('\n\n');
    }

    function parseOcrInstallmentSchedule(rawText) {
      const text = cleanOcrText(rawText);
      const compact = text.replace(/\n+/g, '\n');
      const installments = [];

      // Řádky tabulky: pořadí, VS, smluvní účet, splatnost, částka, měna.
      const rowRegex = /^\s*(\d{1,2})\.?\s+(\d{6,10})\s+(\d{6,12})\s+(\d{1,2}\.\d{1,2}\.\d{4})\s+([\d\s.,]+?)\s*(CZK|Kč|EUR|€)\b/gim;
      let row;
      while ((row = rowRegex.exec(compact)) !== null) {
        const amount = parsePdfAmount(row[5]);
        const date = parseCzechDateToIso(row[4]);
        if (amount === null || !date) continue;
        installments.push({
          customer: '',
          account: row[3],
          order: Number(row[1]),
          date: date,
          amount: amount,
          currency: /EUR|€/i.test(row[6]) ? 'EUR' : 'Kč',
          vs: row[2]
        });
      }
      installments.sort((a, b) => a.order - b.order);

      // Záložní načtení z druhé strany, pokud OCR tabulku kvůli mřížce nerozpozná.
      const bankMatch = compact.match(/Bankovn[ií]\s+účet\s*[:.]?\s*([0-9]{5,12}\/[0-9]{4})/i)
        || compact.match(/bankovn[ií]\s+účet\s+([0-9]{5,12}\/[0-9]{4})/i);
      const paymentVsMatch = compact.match(/Variabiln[ií]\s+symbol\s*[:.]?\s*(\d{6,10})/i)
        || compact.match(/variabiln[ií]m\s+symbolem\s+(\d{6,10})/i);
      const monthlyMatch = compact.match(/M[eě]s[ií][cč]n[ií]\s+spl[aá]tka\s*[:.]?\s*([\d\s.,]+)\s*(Kč|CZK|EUR|€)/i);

      /*
       * OCR může u tabulky s barevným pozadím vynechat první datový řádek,
       * přestože 2. a 3. splátku přečte správně. Pokud tedy první rozpoznaná
       * splátka nese pořadí 2, doplníme řádek č. 1 z bezpečně dostupných
       * údajů v dokumentu:
       *   - částka z „Měsíční splátka“ (případně ze 2. splátky),
       *   - VS z platebních údajů / 2. splátky,
       *   - smluvní účet z rozpoznaného řádku,
       *   - splatnost o jeden kalendářní měsíc před 2. splátkou.
       *
       * Tím se např. 15.11.2026 správně doplní na 15.10.2026.
       */
      if (installments.length && installments[0].order === 2) {
        const second = installments[0];
        const monthlyAmount = monthlyMatch ? parsePdfAmount(monthlyMatch[1]) : null;

        const parts = String(second.date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (parts) {
          const year = Number(parts[1]);
          const month = Number(parts[2]);
          const day = Number(parts[3]);

          // Posun o jeden kalendářní měsíc zpět se zachováním dne splatnosti.
          const prevMonthIndex = month - 2; // JS Date: 0 = leden
          const prevDate = new Date(Date.UTC(year, prevMonthIndex, day));
          const prevIso =
            prevDate.getUTCFullYear() + '-' +
            String(prevDate.getUTCMonth() + 1).padStart(2, '0') + '-' +
            String(prevDate.getUTCDate()).padStart(2, '0');

          installments.unshift({
            customer: second.customer || '',
            account: second.account || '',
            order: 1,
            date: prevIso,
            amount: monthlyAmount !== null ? monthlyAmount : second.amount,
            currency: second.currency || (monthlyMatch && /EUR|€/i.test(monthlyMatch[2]) ? 'EUR' : 'Kč'),
            vs: paymentVsMatch ? paymentVsMatch[1] : (second.vs || '')
          });
        }
      }

      const invoiceVsMatch = compact.match(/faktu[rř]e\s+s\s+variabiln[ií]m\s+symbolem\s*[:.]?\s*(\d{6,10})/i)
        || compact.match(/kalend[aá][rř]\s+se\s+vztahuje[\s\S]{0,100}?variabiln[ií]m\s+symbolem\s*[:.]?\s*(\d{6,10})/i);

      let company = '';
      const bankAccount = bankMatch ? bankMatch[1] : '';
      if (bankAccount === '3131444/0100' || /Dobrá\s+Energie|Dobra\s+Energie|dobra-energie/i.test(compact)) company = 'de';
      if (['9960227/0100', '2108721845/2700'].includes(bankAccount) || /\bEPET\b/i.test(compact)) company = 'epet';

      let commodity = '';
      if (/dod[aá]vk(?:u|y)\s+elekt[rř]in(?:y|u)|za\s+dod[aá]vky\s+elekt[rř]iny/i.test(compact)) commodity = 'elektřiny';
      else if (/dod[aá]vk(?:u|y)\s+plynu|za\s+dod[aá]vky\s+plynu/i.test(compact)) commodity = 'plynu';

      // Adresát – první blok mezi „Adresát“ a „Místo a datum“.
      let fullName = '';
      let street = '';
      let city = '';
      let postalCode = '';
      const lines = compact.split('\n').map(normalizePdfLine).filter(Boolean);
      const addrStart = lines.findIndex(line => /^Adres[aá]t\b/i.test(line));
      const addrEnd = lines.findIndex((line, idx) => idx > addrStart && /^M[ií]sto\s+a\s+datum/i.test(line));
      if (addrStart >= 0) {
        const block = lines.slice(addrStart + 1, addrEnd > addrStart ? addrEnd : addrStart + 8)
          .map(line => line.replace(/^[.·•\s]+|[.·•\s]+$/g, ''))
          .filter(line => line && !/^[.·•]+$/.test(line));
        const postalIdx = block.findIndex(line => /\b\d{3}\s?\d{2}\b/.test(line));
        if (block[0]) fullName = block[0];
        if (block[1]) street = block[1];
        if (postalIdx >= 0) {
          const pm = block[postalIdx].match(/\b(\d{3})\s?(\d{2})\b/);
          if (pm) postalCode = pm[1] + ' ' + pm[2];
          city = normalizePdfLine(block[postalIdx].replace(/\b\d{3}\s?\d{2}\b/, '')) || (postalIdx > 1 ? block[postalIdx - 1] : '');
        } else if (block[2]) city = block[2];
      }
      const person = splitPdfCustomerName(fullName, true);

      const first = installments.find(item => Number(item.order) === 1) || {};
      if (!installments.length && monthlyMatch && paymentVsMatch) {
        // Bez tabulky neznáme bezpečně termíny; proto e-mail nepředvyplňujeme falešným datem.
        // Uživateli níže zobrazíme konkrétní chybu.
      }

      return {
        company: company,
        bankAccount: bankAccount,
        jmeno: person.jmeno || fullName,
        prijmeni: person.prijmeni || '',
        pohlavi: person.pohlavi || (/s\.\s*r\.\s*o\.?|a\.\s*s\.?/i.test(fullName) ? 'firma' : 'muz'),
        street: street,
        city: city,
        postalCode: postalCode,
        customerAccount: first.account || '',
        paymentVs: first.vs || (paymentVsMatch ? paymentVsMatch[1] : ''),
        invoiceVs: invoiceVsMatch ? invoiceVsMatch[1] : '',
        currency: first.currency || (monthlyMatch && /EUR|€/i.test(monthlyMatch[2]) ? 'EUR' : 'Kč'),
        commodity: commodity,
        reportedTotal: installments.length ? installments.reduce((sum, item) => sum + item.amount, 0) : null,
        installments: installments,
        ocrUsed: true
      };
    }

    function parsePdfAmount(value) {
      let cleaned = String(value || '')
        .replace(/Kč|CZK|EUR|€/gi, '')
        .replace(/\s/g, '')
        .trim();

      if (!cleaned) return null;

      // České částky: tečka je oddělovač tisíců, čárka desetinný oddělovač.
      // 52.485 Kč -> 52485; 52.485,50 Kč -> 52485.50.
      if (cleaned.includes(',')) {
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
        cleaned = cleaned.replace(/\./g, '');
      }

      const amount = Number(cleaned);
      return Number.isFinite(amount) ? amount : null;
    }

    function parseCzechDateToIso(value) {
      const match = String(value || '').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (!match) return '';
      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      const check = new Date(Date.UTC(year, month - 1, day));
      if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return '';
      return String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    }

    function splitPdfCustomerName(fullName, addressOrder) {
      const clean = normalizePdfLine(fullName);
      const isCompany = /\b(s\.?\s*r\.?\s*o\.?|a\.?\s*s\.?|spol\.|družstvo|z\.?\s*s\.?|IČO)\b/i.test(clean);
      if (isCompany) return { jmeno: clean, prijmeni: '', pohlavi: 'firma' };

      const parts = clean.split(' ').filter(Boolean);
      if (parts.length < 2) return { jmeno: clean, prijmeni: '', pohlavi: 'muz' };

      let jmeno;
      let prijmeni;
      if (addressOrder) {
        jmeno = parts.shift();
        prijmeni = parts.join(' ');
      } else {
        prijmeni = parts.shift();
        jmeno = parts.join(' ');
      }

      const pohlavi = /ová$/i.test(prijmeni) ? 'zena' : 'muz';
      return { jmeno: jmeno, prijmeni: prijmeni, pohlavi: pohlavi };
    }

    function parseInstallmentSchedule(lines) {
      const normalized = lines.map(normalizePdfLine).filter(Boolean);
      const fullText = normalized.join('\n');
      const installments = [];

      normalized.forEach(function(line) {
        const match = line.match(/^(.*?)\s+(\d{6,})\s+(\d{1,2})\s+(\d{1,2}\.\d{1,2}\.\d{4})\s+([\d\s.,]+?)\s*(Kč|CZK|EUR|€)\s+(\d{6,})$/i);
        if (!match) return;

        const amount = parsePdfAmount(match[5]);
        const isoDate = parseCzechDateToIso(match[4]);
        if (amount === null || !isoDate) return;

        installments.push({
          customer: normalizePdfLine(match[1]),
          account: match[2],
          order: Number(match[3]),
          date: isoDate,
          amount: amount,
          currency: /EUR|€/i.test(match[6]) ? 'EUR' : 'Kč',
          vs: match[7]
        });
      });

      installments.sort(function(a, b) { return a.order - b.order; });

      const addressIndex = normalized.findIndex(function(line) { return /^Adresa:?$/i.test(line); });
      const addressRows = [];
      if (addressIndex >= 0) {
        for (let i = addressIndex + 1; i < normalized.length && addressRows.length < 6; i++) {
          const line = normalized[i];
          if (/Jméno zákazníka|Smluvní účet.*Splátka|Celková dlužná částka/i.test(line)) break;
          if (!/^Zákaznický účet:/i.test(line)) addressRows.push(line);
        }
      }

      const postalIndex = addressRows.findIndex(function(line) { return /\b\d{3}\s?\d{2}\b/.test(line); });
      const postalLine = postalIndex >= 0 ? addressRows[postalIndex] : '';
      const postalMatch = postalLine.match(/\b(\d{3})\s?(\d{2})\b/);
      const cityFromPostal = postalMatch
        ? normalizePdfLine(postalLine.replace(postalMatch[0], ''))
        : '';

      const nameFromAddress = addressRows.length > 0 && !/\d/.test(addressRows[0]);
      const fullName = nameFromAddress
        ? addressRows[0]
        : (installments[0] ? installments[0].customer : '');
      const person = splitPdfCustomerName(fullName, nameFromAddress);

      const customerAccountMatch = fullText.match(/Zákaznický\s+účet\s*:\s*(\d{6,})/i);
      const invoiceVsMatch = fullText.match(/(?:VS\s+faktury|variabilní\s+symbol\s+faktury)\s*[:č.\s]*([0-9]{6,})/i);
      const bankAccountMatch = fullText.match(/\b(\d{5,10}\/\d{4})\b/);
      const totalMatch = fullText.match(/Celková\s+dlužná\s+částka\s+([\d\s.,]+?)\s*(Kč|CZK|EUR|€)/i);
      const firstInstallment = installments.find(item => Number(item.order) === 1) || {};

      let company = '';
      if (bankAccountMatch && bankAccountMatch[1] === '9960227/0100') company = 'epet';
      if (bankAccountMatch && bankAccountMatch[1] === '3131444/0100') company = 'de';

      let commodity = '';
      if (/\belektřin(?:a|y|u|ě)\b/i.test(fullText)) commodity = 'elektřiny';
      if (/\bplyn(?:u|em|ě)?\b/i.test(fullText)) commodity = 'plynu';

      let city = '';
      if (postalIndex > 2) city = addressRows[postalIndex - 1];
      else city = cityFromPostal;

      return {
        company: company,
        bankAccount: bankAccountMatch ? bankAccountMatch[1] : '',
        jmeno: person.jmeno,
        prijmeni: person.prijmeni,
        pohlavi: person.pohlavi,
        street: addressRows[1] || '',
        city: city,
        postalCode: postalMatch ? postalMatch[1] + ' ' + postalMatch[2] : '',
        customerAccount: customerAccountMatch ? customerAccountMatch[1] : (firstInstallment.account || ''),
        paymentVs: firstInstallment.vs || '',
        invoiceVs: invoiceVsMatch ? invoiceVsMatch[1] : '',
        currency: firstInstallment.currency || (totalMatch && /EUR|€/i.test(totalMatch[2]) ? 'EUR' : 'Kč'),
        commodity: commodity,
        reportedTotal: totalMatch ? parsePdfAmount(totalMatch[1]) : null,
        installments: installments
      };
    }

    function setPdfField(id, value) {
      const field = document.getElementById(id);
      if (field) field.value = value === null || value === undefined ? '' : value;
    }

    function showPdfImportStatus(type, title, details) {
      const status = document.getElementById('pdfImportStatus');
      if (!status) return;
      const icon = type === 'success' ? 'bi-check-circle-fill'
        : (type === 'danger' ? 'bi-exclamation-triangle-fill' : 'bi-info-circle-fill');
      const items = Array.isArray(details) ? details.filter(Boolean) : [];
      status.innerHTML =
        '<div class="alert alert-' + type + '">' +
          '<div class="d-flex align-items-start gap-2">' +
            '<i class="bi ' + icon + ' mt-1"></i>' +
            '<div><strong>' + escapePdfStatus(title) + '</strong>' +
              (items.length ? '<ul>' + items.map(function(item) {
                return '<li>' + escapePdfStatus(item) + '</li>';
              }).join('') + '</ul>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
    }

    function fillFormFromSchedule(data, fileName) {
      if (!data.installments.length) {
        throw new Error('V PDF nebyl nalezen rozpis splátek v očekávaném formátu.');
      }

      if (data.company) {
        const companyField = document.getElementById(data.company === 'de' ? 'spol_de' : 'spol_epet');
        if (companyField) companyField.checked = true;
      }

      setPdfField('jmeno', data.jmeno);
      setPdfField('prijmeni', data.prijmeni);
      setPdfField('pohlavi', data.pohlavi);
      setPdfField('ulice_trvala', data.street);
      setPdfField('mesto_trvala', data.city);
      setPdfField('psc_trvala', data.postalCode);
      setPdfField('VS', data.paymentVs);
      setPdfField('VS_FA', data.invoiceVs);
      setPdfField('zu', data.customerAccount);
      setPdfField('mena', data.currency);
      setPdfField('komodita', data.commodity);

      manualDates.clear();
      salutationIdentity = null;
      for (let i = 1; i <= maxSplatky; i++) {
        document.getElementById('splatnost_' + i).value = '';
        document.getElementById('castka_' + i).value = '';
      }

      // Každou splátku zapisujeme podle jejího SKUTEČNÉHO označení v PDF.
      // Splátka 1 -> pole 1, splátka 2 -> pole 2 atd.
      // E-mailová šablona čte výhradně pole splátky č. 1.
      const usableInstallments = data.installments
        .filter(function(item) {
          const order = Number(item.order);
          return Number.isInteger(order) && order >= 1 && order <= maxSplatky;
        })
        .sort(function(a, b) { return Number(a.order) - Number(b.order); });

      const installmentOne = usableInstallments.find(function(item) {
        return Number(item.order) === 1;
      });
      if (!installmentOne) {
        throw new Error('V PDF nebyla nalezena splátka označená 1. Do e-mailové šablony proto nebyla dosazena jiná splátka.');
      }

      const highestOrder = usableInstallments.reduce(function(max, item) {
        return Math.max(max, Number(item.order));
      }, 1);
      visibleSplatky = Math.max(1, highestOrder);

      for (let i = 1; i <= maxSplatky; i++) {
        document.getElementById('row_splatka_' + i).classList.toggle('d-none', i > visibleSplatky);
      }

      usableInstallments.forEach(function(item) {
        const order = Number(item.order);
        document.getElementById('splatnost_' + order).value = item.date;
        manualDates.add(order);
        document.getElementById('castka_' + order).value = formatAmount(String(item.amount));
      });

      aktualizujOsloveni();
      spocitejCelkove();
      renderEmailPreview();

      const calculatedTotal = usableInstallments.reduce(function(sum, item) { return sum + item.amount; }, 0);
      const details = [
        'Načten zákazník ' + [data.jmeno, data.prijmeni].filter(Boolean).join(' ') + ' a ' + usableInstallments.length + ' splátek. Pro e-mail byla použita výhradně splátka označená 1.',
        data.customerAccount ? 'Smluvní účet: ' + data.customerAccount + ', VS platby: ' + data.paymentVs + '.' : '',
        !data.company ? 'Společnost se z PDF nepodařilo určit - zkontrolujte výběr EPET / Dobrá Energie.' : '',
        !data.street || !data.city || !data.postalCode ? 'Adresu se nepodařilo načíst kompletně - chybějící část doplňte ručně.' : '',
        !data.commodity ? 'Komoditu je potřeba vybrat ručně - v PDF není uvedena.' : '',
        !data.invoiceVs ? 'VS faktury je potřeba doplnit ručně - v PDF není uveden.' : '',
        data.installments.length > maxSplatky ? 'PDF obsahuje více než ' + maxSplatky + ' splátek; načteno bylo prvních ' + maxSplatky + '.' : '',
        data.reportedTotal !== null && Math.abs(data.reportedTotal - calculatedTotal) > 0.01
          ? 'Součet načtených splátek se liší od celkové částky v PDF. Údaje prosím zkontrolujte.'
          : '',
        'Před vygenerováním dokumentu prosím zkontrolujte oslovení a všechny načtené údaje.'
      ];

      showPdfImportStatus('success', 'PDF "' + fileName + '" bylo úspěšně načteno' + (data.ocrUsed ? ' pomocí OCR.' : '.'), details);
      goToStep(1);
    }

    async function handlePdfImport(file) {
      if (!file) return;
      if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        showPdfImportStatus('danger', 'Vybraný soubor není PDF.', ['Zvolte prosím splátkový kalendář ve formátu PDF.']);
        return;
      }

      const button = document.getElementById('pdfImportButton');
      button.disabled = true;
      button.innerHTML = '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Načítám…';
      showPdfImportStatus('info', 'Zpracovávám PDF…', ['Údaje se načítají pouze v tomto prohlížeči.']);

      try {
        const filled = await readPdfFormSchedule(file);
        if (filled) {
          fillFormFromSchedule(filled, file.name);
          return;
        }
        const lines = await extractPdfLines(file);
        if (lines.length) {
          const parsed = parseInstallmentSchedule(lines);
          if (parsed && parsed.installments && parsed.installments.length) {
            fillFormFromSchedule(parsed, file.name);
            return;
          }
        }

        // PDF bez textové vrstvy nebo text, který neodpovídá známému rozpisu: OCR fallback.
        showPdfImportStatus('info', 'PDF nemá použitelnou textovou vrstvu.', [
          'Automaticky přepínám na OCR. Dokument není potřeba převádět ani upravovat.'
        ]);
        const ocrText = await extractPdfTextByOcr(file);
        const parsedOcr = parseOcrInstallmentSchedule(ocrText);
        if (!parsedOcr.installments.length) {
          throw new Error('OCR sice dokument přečetlo, ale nepodařilo se spolehlivě rozpoznat řádky splátek. Zkontrolujte kvalitu PDF nebo údaje doplňte ručně.');
        }
        fillFormFromSchedule(parsedOcr, file.name);
      } catch (error) {
        showPdfImportStatus('danger', 'PDF se nepodařilo načíst.', [error && error.message ? error.message : 'Neznámá chyba při zpracování souboru.']);
      } finally {
        button.disabled = false;
        button.innerHTML = '<i class="bi bi-upload me-1"></i> Vybrat PDF';
        document.getElementById('pdfImportInput').value = '';
      }
    }

    function setupPdfImport() {
      const input = document.getElementById('pdfImportInput');
      const button = document.getElementById('pdfImportButton');
      const dropZone = document.getElementById('pdfDropZone');
      if (!input || !button || !dropZone) return;

      button.addEventListener('click', function() { input.click(); });
      input.addEventListener('change', function() { handlePdfImport(input.files && input.files[0]); });

      ['dragenter', 'dragover'].forEach(function(eventName) {
        dropZone.addEventListener(eventName, function(event) {
          event.preventDefault();
          dropZone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function(eventName) {
        dropZone.addEventListener(eventName, function(event) {
          event.preventDefault();
          dropZone.classList.remove('is-dragover');
        });
      });
      dropZone.addEventListener('drop', function(event) {
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        handlePdfImport(file);
      });
    }

    function initInstallments() {
      const container = document.getElementById('installments-container');
      let html = '';
      for (let i = 1; i <= maxSplatky; i++) {
        let dnone = i > visibleSplatky ? 'd-none' : '';
        html += `
          <div class="row g-2 mb-2 installment-row ${dnone}" id="row_splatka_${i}">
            <div class="col-md-6">
              <div class="form-floating">
                <input type="date" class="form-control" id="splatnost_${i}" name="splatnost_${i}" placeholder=" ">
                <label for="splatnost_${i}">Splatnost ${i}. splátky</label>
              </div>
            </div>
            <div class="col-md-6">
              <div class="form-floating">
                <input type="text" class="form-control castka-input" id="castka_${i}" name="castka_${i}" placeholder=" " inputmode="decimal">
                <label for="castka_${i}">Částka ${i}. splátky</label>
              </div>
            </div>
          </div>
        `;
      }
      container.innerHTML = html;

      for (let i = 1; i <= maxSplatky; i++) {
        const dateEl = document.getElementById(`splatnost_${i}`);
        const castkaEl = document.getElementById(`castka_${i}`);
        
        if (i === 1) {
            dateEl.addEventListener('change', autofillNextInstallmentsFromFirst);
            dateEl.addEventListener('blur', autofillNextInstallmentsFromFirst);
        } else {
            dateEl.addEventListener('change', function() { manualDates.add(i); renderEmailPreview(); });
        }

        castkaEl.addEventListener('input', spocitejCelkove);
        castkaEl.addEventListener('blur', function() { formatAmountField(`castka_${i}`); spocitejCelkove(); });
      }
    }

    /* ====== Přidávání a odebírání splátek ====== */
    function pridatSplatku() {
        if (visibleSplatky < maxSplatky) {
            visibleSplatky++;
            document.getElementById(`row_splatka_${visibleSplatky}`).classList.remove('d-none');
            autofillNextInstallmentsFromFirst();
        }
    }

    function odebratSplatku() {
        if (visibleSplatky > 1) {
            document.getElementById(`row_splatka_${visibleSplatky}`).classList.add('d-none');
            document.getElementById(`castka_${visibleSplatky}`).value = ""; 
            document.getElementById(`splatnost_${visibleSplatky}`).value = "";
            manualDates.delete(visibleSplatky);
            visibleSplatky--;
            spocitejCelkove();
        }
    }

    /* ====== Auto posun měsíců ====== */
    function installmentDate(year, month) {
      const d = new Date(year, month, 15);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-15`;
    }
    function initializeInstallmentDates() {
      const now = new Date();
      document.getElementById('splatnost_1').value = installmentDate(now.getFullYear(), now.getMonth() + (now.getDate() > 15 ? 1 : 0));
      autofillNextInstallmentsFromFirst();
    }
    function autofillNextInstallmentsFromFirst() {
      const firstRaw = document.getElementById('splatnost_1').value;
      if (!firstRaw) { renderEmailPreview(); return; }
      const [year, month] = firstRaw.split('-').map(Number);
      for (let i = 2; i <= visibleSplatky; i++) {
        if (!manualDates.has(i)) {
          document.getElementById(`splatnost_${i}`).value = installmentDate(year, month - 1 + i - 1);
        }
      }
      renderEmailPreview();
    }

    /* ====== Skloňování příjmení a oslovení ====== */
    function sklonujPrijmeni(prijmeni, pohlavi) {
      if (pohlavi === 'muz') {
         if (prijmeni.match(/^Jaroš$/i)) return 'pane Jaroši';
    if (prijmeni.match(/ř$/i))      return 'pane ' + prijmeni + 'i';
    if (prijmeni.match(/el$/i))     return 'pane ' + prijmeni.replace(/el$/i, "le");
    if (prijmeni.match(/al$/i))     return 'pane ' + prijmeni + 'e';
    if (prijmeni.match(/l$/i))      return 'pane ' + prijmeni + 'e';
    if (prijmeni.match(/vička$/i))  return 'pane ' + prijmeni.replace(/vička$/i, "vičko");
    if (prijmeni.match(/ka$/i))     return 'pane ' + prijmeni.replace(/ka$/i, "ko");
    if (prijmeni.match(/ák$/i))     return 'pane ' + prijmeni.replace(/ák$/i, "áku");
    if (prijmeni.match(/ek$/i))     return 'pane ' + prijmeni.replace(/ek$/i, "ku");
    if (prijmeni.match(/ík$/i))     return 'pane ' + prijmeni.replace(/ík$/i, "íku");
    if (prijmeni.match(/ch$/i))     return 'pane ' + prijmeni + 'u';
    if (prijmeni.match(/ec$/i))     return 'pane ' + prijmeni.replace(/ec$/i, "če");
    if (prijmeni.match(/eš$/i))     return 'pane ' + prijmeni.replace(/eš$/i, "eši");
    if (prijmeni.match(/or$/i))     return 'pane ' + prijmeni.replace(/or$/i, "ore");
    if (prijmeni.match(/oš$/i))     return 'pane ' + prijmeni.replace(/oš$/i, "oši");
    if (prijmeni.match(/uš$/i))     return 'pane ' + prijmeni.replace(/uš$/i, "uši");
    if (prijmeni.match(/ší$/i))     return 'pane ' + prijmeni;
    if (prijmeni.match(/lieb$/i))   return 'pane ' + prijmeni.replace(/lieb$/i, "liebe");
    if (prijmeni.match(/[sj]$/i))   return 'pane ' + prijmeni + 'i';
    if (prijmeni.match(/áč$/i))     return 'pane ' + prijmeni + 'i';
    if (prijmeni.match(/(sch|ss|rz|z|x)$/i)) return 'pane ' + prijmeni + "i";
    if (prijmeni.match(/a$/i))      return 'pane ' + prijmeni.replace(/a$/i, "o");
    if (prijmeni.match(/[bcčdďfghjklmnňpqrřsštťvwxzž]$/i)) return 'pane ' + prijmeni + "e";
        
        return 'pane ' + prijmeni;
      } else {
        if (prijmeni.match(/ová$/i)) return 'paní ' + prijmeni;
        if (prijmeni.match(/á$/i))   return 'paní ' + prijmeni;
        if (prijmeni.match(/a$/i))   return 'paní ' + prijmeni;
        if (prijmeni.match(/e$/i))   return 'paní ' + prijmeni;
        
        return 'paní ' + prijmeni;
      }
    }

    function aktualizujOsloveni() {
      const pohlavi = document.getElementById('pohlavi').value;
      const prijmeniInput = document.getElementById('prijmeni');
      const osloveniField = document.getElementById('osloveni_formalne');

      const identity = JSON.stringify([pohlavi, (prijmeniInput.value || '').trim()]);
      if (identity === salutationIdentity) { renderEmailPreview(); return; }
      salutationIdentity = identity;
      if (pohlavi === 'firma') {
        prijmeniInput.required = false;
        osloveniField.value = 'Vážený obchodní partnere';
        renderEmailPreview();
        return;
      }
      
      prijmeniInput.required = true;
      const prijmeni = (prijmeniInput.value || '').trim();
      if (prijmeni) {
        const prefix = (pohlavi === 'muz' ? 'Vážený ' : 'Vážená ');
        osloveniField.value = prefix + sklonujPrijmeni(prijmeni, pohlavi);
      } else {
        osloveniField.value = '';
      }
      renderEmailPreview();
    }

    document.getElementById('pohlavi').addEventListener('change', aktualizujOsloveni);
    document.getElementById('prijmeni').addEventListener('input', aktualizujOsloveni);
    
    /* Aktualizace emailu při změně společnosti (nové rádio karty) */
    document.querySelectorAll('input[name="spolecnost"]').forEach(el => {
      el.addEventListener('change', renderEmailPreview);
    });

    /* ====== Datum – předvyplnit dnešek ====== */
    function setToday(){
      const el = document.getElementById('datum');
      if(!el) return;
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth()+1).padStart(2,'0');
      const dd = String(d.getDate()).padStart(2,'0');
      el.value = `${yyyy}-${mm}-${dd}`;
    }

    function formatDateInputToCZ(dateStr) {
      if (!dateStr) return '';
      const [year, month, day] = dateStr.split("-");
      return `${day}.${month}.${year}`;
    }

    /* ====== Formát částky ====== */
    function formatAmount(str) {
      const cents = amountToCents(str);
      return cents === null ? '' : centsToAmount(cents);
    }

    function formatAmountField(id) {
      const el = document.getElementById(id);
      if (!el) return;
      const formatted = formatAmount(el.value);
      if (formatted) el.value = formatted;
    }

    /* ====== Automatický součet částek ====== */
    function spocitejCelkove() {
      let cents = 0;
      for (let i = 1; i <= visibleSplatky; i++) {
        cents += amountToCents(document.getElementById('castka_' + i).value) || 0;
      }
      document.getElementById('celkem').value = centsToAmount(cents);
      renderEmailPreview();
    }

    /* ====== Helpery: pro první 3 splátky ====== */
    function copyFirstAmountToOthers() {
      const raw = document.getElementById('castka_1').value || '';
      const c1 = parseFloat(raw.replace(/\s/g,'').replace(',', '.'));
      if (isNaN(c1)) { showCopyStatus("Nejprve vyplňte částku 1. splátky.", false); return; }
      
      const formatted = formatAmount(c1.toString());
      if(visibleSplatky >= 2) document.getElementById('castka_2').value = formatted;
      if(visibleSplatky >= 3) document.getElementById('castka_3').value = formatted;
      spocitejCelkove();
    }

    function setSecondThirdMinusOne() {
      const raw = document.getElementById('castka_1').value || '';
      const c1 = parseFloat(raw.replace(/\s/g,'').replace(',', '.'));
      if (isNaN(c1) || c1 <= 1) { showCopyStatus("Částka musí být vyšší než 1 Kč.", false); return; }
      
      const formatted = formatAmount((c1 - 1).toString());
      if(visibleSplatky >= 2) document.getElementById('castka_2').value = formatted;
      if(visibleSplatky >= 3) document.getElementById('castka_3').value = formatted;
      spocitejCelkove();
    }

    function setThirdMinusOne() {
      const raw = document.getElementById('castka_1').value || '';
      const c1 = parseFloat(raw.replace(/\s/g,'').replace(',', '.'));
      if (isNaN(c1) || c1 <= 1) { showCopyStatus("Částka musí být vyšší než 1 Kč.", false); return; }
      
      if(visibleSplatky >= 2) document.getElementById('castka_2').value = formatAmount(c1.toString());
      if(visibleSplatky >= 3) document.getElementById('castka_3').value = formatAmount((c1 - 1).toString());
      spocitejCelkove();
    }

    /* PDF templates are embedded in this file. PDF output never calls GAS. */
    const PDF_CONFIG = {
      epet_czk: { bankAccount: '9960227/0100', currency: 'Kč' },
      epet_eur: { bankAccount: '2108721845/2700', currency: 'EUR' },
      de_czk: { bankAccount: '3131444/0100', currency: 'Kč' }
    };
    let lastPdfUrl = null;

    function pdfConfig(company, currency) {
      const key = company + (currency === 'EUR' ? '_eur' : '_czk');
      if (!PDF_CONFIG[key]) {
        throw new Error('Pro Dobrou Energii není přiložena PDF šablona v EUR. Pro tento výstup je dostupná měna Kč.');
      }
      return { key: key, ...PDF_CONFIG[key] };
    }

    function bytesFromBase64(value) {
      return Uint8Array.from(atob(value), ch => ch.charCodeAt(0));
    }

    function amountToCents(value) {
      const clean = String(value ?? '').replace(/\s/g, '').replace(',', '.');
      if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
      const [whole, decimal = ''] = clean.split('.');
      const cents = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
      return Number.isSafeInteger(cents) ? cents : null;
    }

    function centsToAmount(cents) {
      return Math.floor(cents / 100) + ',' + String(cents % 100).padStart(2, '0');
    }

    function pdfValidationError(message, id) {
      if (id) {
        const field = document.getElementById(id);
        const step = field && field.closest('.wizard-step');
        if (step) goToStep(Number(step.id.slice(5)));
        if (field) {
          field.setCustomValidity(message);
          field.reportValidity();
          field.focus();
          field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
        }
      }
      throw new Error(message);
    }

    function collectPdfData() {
      const value = id => document.getElementById(id).value.trim();
      const company = document.querySelector('input[name="spolecnost"]:checked').value;
      const currency = value('mena');
      pdfConfig(company, currency);
      const required = {
        jmeno: 'Vyplňte jméno nebo název firmy.',
        komodita: 'Vyberte komoditu.',
        ulice_trvala: 'Vyplňte ulici.',
        mesto_trvala: 'Vyplňte město.',
        psc_trvala: 'Vyplňte PSČ.',
        datum: 'Vyplňte datum vytváření dokumentu.',
        VS: 'Vyplňte variabilní symbol platby.',
        VS_FA: 'Vyplňte variabilní symbol faktury.',
        zu: 'Vyplňte smluvní účet.'
      };
      if (value('pohlavi') !== 'firma') required.prijmeni = 'Vyplňte příjmení.';
      for (const [id, message] of Object.entries(required)) {
        document.getElementById(id).setCustomValidity('');
        if (!value(id)) pdfValidationError(message, id);
      }
      for (const id of ['VS', 'VS_FA']) {
        if (!/^\d{1,10}$/.test(value(id))) {
          pdfValidationError('Variabilní symbol musí obsahovat 1 až 10 číslic.', id);
        }
      }
      const installments = [];
      let totalCents = 0;
      for (let i = 1; i <= visibleSplatky; i++) {
        const date = value('splatnost_' + i);
        const cents = amountToCents(value('castka_' + i));
        if (!date) pdfValidationError('Vyplňte splatnost ' + i + '. splátky.', 'splatnost_' + i);
        if (cents === null || cents <= 0) {
          pdfValidationError('Vyplňte kladnou částku ' + i + '. splátky s nejvýše dvěma desetinnými místy.', 'castka_' + i);
        }
        totalCents += cents;
        if (!Number.isSafeInteger(totalCents)) throw new Error('Součet částek je příliš vysoký.');
        installments.push({ date: formatDateInputToCZ(date), cents: cents });
      }
      aktualizujOsloveni();
      if (!value('osloveni_formalne')) pdfValidationError('Vyplňte oslovení.', 'osloveni_formalne');
      document.getElementById('celkem').value = centsToAmount(totalCents);
      return {
        company, currency, installments, totalCents,
        name: [value('jmeno'), value('pohlavi') === 'firma' ? '' : value('prijmeni')].filter(Boolean).join(' '),
        street: value('ulice_trvala'), city: value('mesto_trvala'), postalCode: value('psc_trvala'),
        place: value('misto_vystaveni'), date: formatDateInputToCZ(value('datum')),
        salutation: value('osloveni_formalne').replace(/,+$/, '') + ',',
        commodity: value('komodita'), invoiceVs: value('VS_FA'), paymentVs: value('VS'),
        customerAccount: value('zu')
      };
    }

    async function createFilledPdf(data) {
      const config = pdfConfig(data.company, data.currency);
      const assets = JSON.parse(document.getElementById('pdf-assets').textContent);
      if (!window.PDFLib || !window.fontkit) throw new Error('Nepodařilo se načíst podporu pro vytvoření PDF.');
      const doc = await PDFLib.PDFDocument.load(bytesFromBase64(assets.templates[config.key]));
      doc.registerFontkit(window.fontkit);
      // Keep all bundled glyphs embedded so the resulting form stays editable.
      const font = await doc.embedFont(bytesFromBase64(assets.font), { subset: false });
      const characters = new Set(font.getCharacterSet());
      const form = doc.getForm();
      const fields = new Map(form.getFields().map(field => [field.getName().replace(/\s/g, '').toLowerCase(), field]));
      const values = new Map();
      function put(name, raw) {
        const field = fields.get(name.replace(/\s/g, '').toLowerCase());
        if (!field || !(field instanceof PDFLib.PDFTextField)) throw new Error('V PDF šabloně chybí pole: ' + name);
        const text = String(raw ?? '').normalize('NFC').replace(/\u00a0/g, ' ');
        for (const ch of text) {
          if (!characters.has(ch.codePointAt(0))) throw new Error('Písmo PDF nepodporuje znak „' + ch + '“ v poli „' + name + '“.');
        }
        const fontSize = 8;
        for (const widget of field.acroField.getWidgets()) {
          const rect = widget.getRectangle();
          if (font.widthOfTextAtSize(text, fontSize) > rect.width - 4) {
            throw new Error('Text v poli „' + name + '“ je delší než prostor v PDF šabloně. Zvětšete příslušné pole v šabloně; text nebyl zkrácen.');
          }
          widget.setDefaultAppearance('/' + font.name + ' ' + fontSize + ' Tf 0 g');
        }
        field.acroField.setDefaultAppearance('/' + font.name + ' ' + fontSize + ' Tf 0 g');
        field.disableRichFormatting();
        field.disableScrolling();
        field.setText(text);
        field.setFontSize(fontSize);
        values.set(field.getName(), text);
      }
      put('jmeno a prijmeni', data.name);
      put('ulice', data.street);
      put('mesto', data.city);
      put('psc', data.postalCode);
      put('misto a datum', [data.place, data.date].filter(Boolean).join(', '));
      put('osloveni', data.salutation);
      put('komodita', data.commodity);
      put('VS_FA', data.invoiceVs);
      put('VS_platby', data.paymentVs);
      put('cislo uctu', config.bankAccount);
      const equalAmounts = data.installments.every(item => item.cents === data.installments[0].cents);
      put('mesicni splatka', equalAmounts ? centsToAmount(data.installments[0].cents) + ' ' + data.currency : 'Dle rozpisu splátek');
      for (let i = 1; i <= 12; i++) {
        const item = data.installments[i - 1];
        put('splatka' + i, item ? String(i) : '');
        put('vs' + i, item ? data.paymentVs : '');
        put('smluvni ucet' + i, item ? data.customerAccount : '');
        put('splatnost' + i, item ? item.date : '');
        put('castka' + i, item ? centsToAmount(item.cents) : '');
        put('mena' + i, item ? data.currency : '');
      }
      put('castka celkem', centsToAmount(data.totalCents));
      put('mena celkem', data.currency);
      form.updateFieldAppearances(font);
      // Also register the Unicode font at AcroForm level for later edits in readers.
      const N = PDFLib.PDFName.of;
      let dr = form.acroForm.dict.lookup(N('DR'), PDFLib.PDFDict);
      if (!dr) { dr = doc.context.obj({}); form.acroForm.dict.set(N('DR'), dr); }
      let fonts = dr.lookup(N('Font'), PDFLib.PDFDict);
      if (!fonts) { fonts = doc.context.obj({}); dr.set(N('Font'), fonts); }
      fonts.set(N(font.name), font.ref);
      form.acroForm.dict.delete(N('NeedAppearances'));
      const bytes = await doc.save({ updateFieldAppearances: false });
      // Check logical form data after serialization, not just painted appearances.
      const check = await PDFLib.PDFDocument.load(bytes);
      const checkForm = check.getForm();
      for (const [name, expected] of values) {
        if ((checkForm.getTextField(name).getText() || '') !== expected) {
          throw new Error('Kontrola uloženého PDF selhala u pole „' + name + '“.');
        }
      }
      return bytes;
    }

    async function downloadPdfFromForm() {
      const out = document.getElementById('vystup');
      const submit = document.querySelector('#splatkovy-formular button[type="submit"]');
      submit.disabled = true;
      try {
        const data = collectPdfData();
        out.innerHTML = '<div class="text-muted"><span class="spinner-border spinner-border-sm me-1" role="status"></span> Generuji dokument… Formulář se neresetuje.</div>';
        const bytes = await createFilledPdf(data);
        if (lastPdfUrl) URL.revokeObjectURL(lastPdfUrl);
        lastPdfUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const filename = 'rozpis-splatek-' + data.company + '-' + (data.currency === 'EUR' ? 'EUR' : 'CZK') + '-' + data.invoiceVs + '.pdf';
        out.innerHTML = '<div class="alert alert-success" role="status"><strong>Dokument byl úspěšně vygenerován.</strong><br><a id="pdfDownloadLink">Stáhnout PDF</a> · <a id="pdfOpenLink" target="_blank" rel="noopener">Otevřít PDF</a></div>';
        const download = document.getElementById('pdfDownloadLink');
        download.href = lastPdfUrl;
        download.download = filename;
        document.getElementById('pdfOpenLink').href = lastPdfUrl;
        download.click();
        showCopyStatus('Dokument byl vygenerován.', true);
      } catch (error) {
        out.innerHTML = '<div class="alert alert-danger" role="alert">' + escapePdfStatus(error.message || 'PDF se nepodařilo vytvořit.') + '</div>';
        showCopyStatus(error.message || 'PDF se nepodařilo vytvořit.', false);
      } finally { submit.disabled = false; }
    }

    // A filled copy of these templates can be imported without text heuristics.
    async function readPdfFormSchedule(file) {
      const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
      const fields = doc.getForm().getFields();
      const map = new Map(fields.filter(field => field instanceof PDFLib.PDFTextField)
        .map(field => [field.getName().replace(/\s/g, '').toLowerCase(), field.getText() || '']));
      const get = name => map.get(name.replace(/\s/g, '').toLowerCase()) || '';
      if (!map.has('jmenoaprijmeni') || !map.has('castka1')) return null;
      const installments = [];
      for (let i = 1; i <= 12; i++) {
        const raw = get('castka' + i);
        const date = get('splatnost' + i);
        if (!raw && !date) continue;
        const cents = amountToCents(raw);
        const iso = parseCzechDateToIso(date.replace(/\s/g, ''));
        if (cents === null || cents <= 0 || !iso) throw new Error('PDF obsahuje neúplnou nebo neplatnou ' + i + '. splátku.');
        installments.push({ date: iso, amount: cents / 100, currency: /EUR|€/i.test(get('mena' + i)) ? 'EUR' : 'Kč',
          vs: get('vs' + i), account: get('smluvni ucet' + i), order: i });
      }
      if (!installments.length) throw new Error('Toto PDF je prázdná šablona. Údaje zadejte do formuláře; šablony pro vytvoření PDF jsou již připravené.');
      const first = installments.find(item => Number(item.order) === 1);
      if (!first) throw new Error('V PDF nebyla nalezena splátka označená 1.');
      if (installments.some(item => item.currency !== first.currency || item.account !== first.account || item.vs !== first.vs)) {
        throw new Error('PDF obsahuje různé měny, smluvní účty nebo VS v jednotlivých splátkách. Tento formulář vyžaduje shodné údaje.');
      }
      const bank = get('cislo uctu');
      const company = bank === '3131444/0100' ? 'de' : ['9960227/0100', '2108721845/2700'].includes(bank) ? 'epet' : '';
      const person = splitPdfCustomerName(get('jmeno a prijmeni'), true);
      const salutation = get('osloveni');
      if (/obchodní partnere/i.test(salutation)) { person.jmeno = get('jmeno a prijmeni'); person.prijmeni = ''; person.pohlavi = 'firma'; }
      else if (/^Vážená/i.test(salutation)) person.pohlavi = 'zena';
      const total = amountToCents(get('castka celkem'));
      return { ...person, company, bankAccount: bank, street: get('ulice'), city: get('mesto'), postalCode: get('psc'),
        customerAccount: first.account, paymentVs: get('VS_platby') || first.vs, invoiceVs: get('VS_FA'),
        currency: first.currency, commodity: get('komodita'), reportedTotal: total === null ? null : total / 100, installments };
    }

    let pdfJsLoading;
    function ensurePdfJs() {
      if (window.pdfjsLib) return Promise.resolve();
      if (pdfJsLoading) return pdfJsLoading;
      pdfJsLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const timeout = setTimeout(() => {
          script.remove(); pdfJsLoading = null;
          reject(new Error('Čtečku PDF se nepodařilo načíst. Pro import PDF z FINANCÍ zkontrolujte připojení k internetu.'));
        }, 15000);
        script.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
        script.onload = () => { clearTimeout(timeout); resolve(); };
        script.onerror = () => { clearTimeout(timeout); pdfJsLoading = null; script.remove(); reject(new Error('Čtečku PDF se nepodařilo načíst. Zkontrolujte připojení k internetu.')); };
        document.head.appendChild(script);
      });
      return pdfJsLoading;
    }

    /* ====== Odeslání na GAS: pouze Word ====== */
    document.getElementById("splatkovy-formular").addEventListener("submit", function (e) {
      e.preventDefault();
      const form = this;
      if (document.getElementById('format_souboru').value === 'pdf') {
        downloadPdfFromForm();
        return;
      }
      const formData = new FormData(form);

      // === SJEDNOCENÍ JMÉNA A PŘÍJMENÍ / NÁZVU FIRMY (PEVNÁ MEZERA) ===
      const pohlavi = formData.get('pohlavi');
      const jmeno = formData.get('jmeno') || '';
      let prijmeni = formData.get('prijmeni') || '';

      if (pohlavi === 'firma') {
          formData.set('prijmeni', ' '); 
          formData.set('adresat_cele_jmeno', jmeno.trim().replace(/ /g, '\u00A0'));
      } else {
          if (!prijmeni) formData.set('prijmeni', ' ');
          formData.set('adresat_cele_jmeno', `${jmeno} ${prijmeni}`.trim().replace(/ /g, '\u00A0'));
      }

      formData.set("datum", formatDateInputToCZ(form.querySelector('[name="datum"]').value));
      formData.set("celkem", document.getElementById("celkem").value);

      for (let i = 1; i <= maxSplatky; i++) {
         const dateVal = form.querySelector(`[name="splatnost_${i}"]`).value;
         formData.set(`splatnost_${i}`, formatDateInputToCZ(dateVal));

         const castkaVal = (form.querySelector(`[name="castka_${i}"]`).value || '').toString();
         const normalizedCastka = parseFloat(castkaVal.replace(/\s/g,'').replace(',','.')) || 0;
         formData.set(`castka_${i}`, normalizedCastka > 0 ? normalizedCastka.toFixed(2) : ''); 
      }

      const vystup = document.getElementById("vystup");
      vystup.innerHTML = '<div class="text-muted"><span class="spinner-border spinner-border-sm me-1" role="status"></span> Generuji dokument… Formulář se neresetuje.</div>';

      // Rozhodnutí o cílové URL podle vybrané společnosti z radio buttonu
      const spolecnost = document.querySelector('input[name="spolecnost"]:checked').value;
      const apiUrl = spolecnost === "de" 
        ? "https://script.google.com/macros/s/AKfycbyXPQI41OS33lbdUCtgKvQ9DuT7hvLH4XxcH8XPJXO743gAV0Q3t5832RIGBTtJht4I/exec" 
        : "https://script.google.com/macros/s/AKfycbxVYXxZUO1dTh4UXU6ehrEq2I8YtrFV-aBkkEsg44hBgQwBpEc3598N2NpuVRM3BP8j/exec";

      fetch(apiUrl, {
        method: "POST",
        body: formData
      })
      .then(res => res.json())
      .then(data => {
        vystup.innerHTML = `
          <div class="alert alert-success d-flex align-items-center" role="alert">
            <i class="bi bi-check2-circle me-2"></i>
            <div>
              <strong>Dokument byl úspěšně vygenerován.</strong><br>
              <a href="${data.url}" target="_blank" rel="noopener">Otevřít / stáhnout dokument</a>
            </div>
          </div>`;
        window.open(data.url, "_blank");
        showCopyStatus("Dokument byl vygenerován.", true);
      })
      .catch(err => {
        vystup.innerHTML = `<div class="alert alert-danger"><i class="bi bi-x-octagon me-2"></i> Chyba: ${escapePdfStatus(err.message)}</div>`;
      });
    });

    /* ====== PSČ autoformát ====== */
    const pscInput = document.getElementById('psc_trvala');
    if (pscInput) {
      pscInput.addEventListener('input', function () {
        let v = this.value.replace(/\D/g, '');
        if (v.length > 3) v = v.slice(0, 3) + ' ' + v.slice(3, 5);
        this.value = v;
      });
    }

    document.getElementById('splatkovy-formular').addEventListener('input', renderEmailPreview);

    /* ====== E-mail šablona – generování ====== */
    function buildEmailTemplate() {
      const osloveni = (document.getElementById('osloveni_formalne').value || 'Vážený zákazníku').trim();
      const vsFa = (document.getElementById('VS_FA').value || '________').trim();
      const komodita = (document.getElementById('komodita').value || '________').trim();
      const vs = (document.getElementById('VS').value || '________').trim();
      const castka1 = (document.getElementById('castka_1').value || '____,__').trim();
      const spl1ISO = document.getElementById('splatnost_1').value;
      const splatnost1 = spl1ISO ? formatDateInputToCZ(spl1ISO) : 'dd.mm.rrrr';
      const mena = (document.getElementById('mena').value || '________').trim();
      
      const spolecnost = document.querySelector('input[name="spolecnost"]:checked').value;
      
      // Výchozí hodnoty pro EPET
      let bankovniUcet = '9960227/0100';
      let portalLink = 'https://zakaznici.epet.cz/login';
      let linkColor = '#94c11f';

      // Změna pro Dobrou Energii
      if (spolecnost === 'de') {
        bankovniUcet = '3131444/0100';
        portalLink = 'https://zakaznici.dobra-energie.eu';
        linkColor = '#F99F1C';
      } else if (mena === 'EUR') {
        bankovniUcet = '2108721845/2700';
      }
      if (spolecnost === 'de' && mena === 'EUR') bankovniUcet = '________';

      // Zbarvení tučného textu podle vybrané společnosti.
      // Inline styl se zachová také po zkopírování do ZIS nebo e-mailového klienta.
      const boldBrandStyle =
        `color:${linkColor} !important;` +
        `background-color:transparent !important;` +
        `font-weight:700;`;

      const html =
`<div style="font-family: Arial, sans-serif; font-size: 11pt; background: transparent !important;">
<p>${escapePdfStatus(osloveni)},</p>
<p>chtěli bychom Vás informovat, že jsme schválili Vaši žádost o poskytnutí splátkového kalendáře. Splátkový kalendář se vztahuje k faktuře s variabilním symbolem <b class="brand-emphasis" style="${boldBrandStyle}">${escapePdfStatus(vsFa)}</b>, která byla vystavena na dodávku ${escapePdfStatus(komodita)}.</p>
<p>Jednotlivé splátky dlužné částky za dodávky ${escapePdfStatus(komodita)} plaťte dle níže uvedeného rozpisu a platebních údajů:</p>
<ul style="padding-left:16px; margin:0 0 8px 0;">
  <li><b class="brand-emphasis" style="${boldBrandStyle}">VS:</b> ${escapePdfStatus(vs)}</li>
  <li><b class="brand-emphasis" style="${boldBrandStyle}">Částka:</b> ${escapePdfStatus(castka1)} ${escapePdfStatus(mena)}</li>
  <li><b class="brand-emphasis" style="${boldBrandStyle}">Bankovní spojení:</b> ${bankovniUcet}</li>
  <li>První splátka je splatná ke dni: <b class="brand-emphasis" style="${boldBrandStyle}">${escapePdfStatus(splatnost1)}</b></li>
</ul><br>
<p>Detailní rozpis splátek najdete v dokumentu přiloženém v příloze tohoto e-mailu.</p>

<p>Rádi bychom Vás také informovali, že požadavky můžete řešit i přes náš Zákaznický portál. Na něm můžete najít faktury, platební kalendář, zadat samoodečet nebo upravit výši zálohových plateb. Přihlásit se do něj můžete prostřednictvím následujícího odkazu
<a href="${portalLink}" target="_blank" class="brand-emphasis" style="${boldBrandStyle} text-decoration:none;">Zákaznický portál</a>.
</p>
</div>`;

      const text =
`${osloveni},

chtěli bychom Vás informovat, že jsme schválili Vaši žádost o poskytnutí splátkového kalendáře. Splátkový kalendář se vztahuje k faktuře s variabilním symbolem ${vsFa}, která byla vystavena na dodávku ${komodita}.

Jednotlivé splátky dlužné částky za dodávky ${komodita} plaťte dle níže uvedeného rozpisu a platebních údajů:
- VS: ${vs}
- Částka: ${castka1} ${mena}
- Bankovní spojení: ${bankovniUcet}
- První splátka je splatná ke dni: ${splatnost1}

Detailní rozpis splátek najdete v dokumentu přiloženém v příloze tohoto e-mailu.

Zákaznický portál – ${portalLink}
`;

      return { html, text, brandColor: linkColor };
    }

    function renderEmailPreview() {
      const box = document.getElementById('emailPreview');
      if (!box) return;
      const tpl = buildEmailTemplate();
      box.innerHTML = tpl.html;
    }

    function showCopyStatus(message, ok = true) {
      const el = document.getElementById('copyStatus');
      if (!el) return;

      el.textContent = message;
      el.classList.remove('text-muted','text-success','text-danger');
      el.classList.add(ok ? 'text-success' : 'text-danger');

      clearTimeout(showCopyStatus._t);
      showCopyStatus._t = setTimeout(() => {
        el.textContent = "";
        el.classList.remove('text-success','text-danger');
        el.classList.add('text-muted');
      }, 3000);
    }

    /* ====== Kopírování: Clipboard API -> fallback execCommand ====== */
    async function kopirovatEmail() {
      try {
        pdfConfig(document.querySelector('input[name="spolecnost"]:checked').value, document.getElementById('mena').value);
      } catch (error) { showCopyStatus(error.message, false); return; }
      const tpl = buildEmailTemplate();

      const innerHtml = tpl.html.replace(/^<div[^>]*>|<\/div>$/g,'');
      const fullHtml = `
        <div style="font-family:Arial, sans-serif; font-size:11pt; background:transparent !important;">
          ${innerHtml}
        </div>
      `;

      // 1) Moderní Clipboard API
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          const htmlBlob = new Blob([fullHtml], { type: "text/html" });
          const textBlob = new Blob([tpl.text], { type: "text/plain" });
          const item = new ClipboardItem({
            "text/html": htmlBlob,
            "text/plain": textBlob
          });
          await navigator.clipboard.write([item]);
          showCopyStatus("Zkopírováno do schránky.", true);
          return;
        }
      } catch (e) {
        // fallback níže
      }

      // 2) Fallback: execCommand přes contentEditable a style !important trik
      const host = document.createElement("div");
      host.style.position = "fixed";
      host.style.left = "-9999px";
      host.style.top = "0";
      host.contentEditable = "true";

      host.innerHTML = `
        <style>
          html, body { background: transparent !important; }
          #payload, #payload p, #payload ul, #payload li, #payload div, #payload em {
            background: transparent !important;
          }
          #payload .brand-emphasis {
            background-color: transparent !important;
            color: ${tpl.brandColor} !important;
            font-weight: 700 !important;
          }
        </style>
        <div id="payload" style="font-family:Arial, sans-serif; font-size:11pt; background:transparent !important;">
          ${innerHtml}
        </div>
      `;

      document.body.appendChild(host);

      const payload = host.querySelector('#payload');
      const range = document.createRange();
      range.selectNodeContents(payload);

      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);

      let ok = false;
      try { ok = document.execCommand("copy"); } catch(e) { ok = false; }

      document.body.removeChild(host);

      if (ok) showCopyStatus("Zkopírováno do schránky.", true);
      else showCopyStatus("Kopírování bylo zablokováno. Označte text a stiskněte Ctrl+C.", false);
    }

    /* Start: inicializace */
    window.addEventListener('load', function() {
      initInstallments(); 
      setToday();
      initializeInstallmentDates();
      aktualizujOsloveni();
      renderEmailPreview();
      setupPdfImport();
    });
  