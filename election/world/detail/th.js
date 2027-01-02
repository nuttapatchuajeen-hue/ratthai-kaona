/* ============================================================================
   election/world/detail/th.js — การ์ดละเอียด: ประเทศไทย (ประเทศที่ 1 จาก 195)
   วาดด้วย world/detail/card.js — ความหมายของแต่ละช่องอยู่ที่หัวไฟล์นั้น
   ----------------------------------------------------------------------------
   · ที่นั่งและผู้ใช้สิทธิ = ผล กกต. ชุดเดียวกับ standings-2569.js และ detail-2569.js
   · เส้นเวลา = timeline-data.js ชุดเดียวกับหน้า "ประวัติ" (แก้ที่ไฟล์นั้นที่เดียว)
   · ชื่อนายกฯ และพรรคร่วมรัฐบาล (เปลี่ยนได้เรื่อย ๆ) อยู่ใน world/profiles-asia.js ช่อง '764'
     แก้ที่นั่นแล้วเปลี่ยนวันที่ asOf ตรงนี้ด้วย
   ========================================================================== */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['764'] = {
  asOf: '29 ธ.ค. 2569', asOfEn: '29 Dec 2026',

  links: [
    { icon: 'chart-column', t: 'คะแนนพรรค', tEn: 'Results', href: 'standings.html?y=2569' },
    { icon: 'landmark', t: 'รัฐสภา', tEn: 'Parliament', href: 'parliament.html?y=2569' },
    { icon: 'clock', t: 'ประวัติ', tEn: 'History', href: 'timeline.html' },
    { icon: 'house', t: 'ท้องถิ่น', tEn: 'Local', href: 'index.html?y=2569&mode=local' }
  ],

  seats: {
    t: 'ผลเลือกตั้ง 8 ก.พ. 2569', tEn: 'Result, 8 Feb 2026',
    majority: 251, top: 8,
    // [ชื่อ, ชื่ออังกฤษ, สี, ส.ส. เขต, บัญชีรายชื่อ] เรียงตามที่นั่งรวม
    parties: [
      ['ภูมิใจไทย', 'Bhumjaithai', '#0E2F6B', 173, 19],
      ['ประชาชน', "People's Party", '#FF6A13', 88, 32],
      ['เพื่อไทย', 'Pheu Thai', '#ED1C24', 58, 16],
      ['กล้าธรรม', 'Kla Tham', '#14A07A', 56, 2],
      ['ประชาธิปัตย์', 'Democrat', '#27AAE1', 10, 11],
      ['ไทรวมพลัง', 'Thai Ruam Palang', '#8E44AD', 5, 1],
      ['ประชาชาติ', 'Prachachat', '#0B6E4F', 4, 1],
      ['พลังประชารัฐ', 'Palang Pracharath', '#3F51B5', 4, 1],
      ['เศรษฐกิจ', 'Economy', '#B7791F', 0, 3],
      ['ไทยสร้างไทย', 'Thai Sang Thai', '#E0218A', 1, 1],
      ['เพื่อชาติไทย', 'Pheu Chart Thai', '#6D4C41', 0, 2],
      ['รวมไทยสร้างชาติ', 'United Thai Nation', '#C81E3A', 0, 2],
      ['โอกาสใหม่', 'Okat Mai', '#7F8C8D', 1, 0],
      ['ใหม่', 'New Party', '#7F8C8D', 0, 1],
      ['ไทยทรัพย์ทวี', 'Thai Sap Thawi', '#95A5A6', 0, 1],
      ['ประชาธิปไตยใหม่', 'New Democracy', '#7F8C8D', 0, 1],
      ['มิติใหม่', 'Miti Mai', '#95A5A6', 0, 1],
      ['ไทยภักดี', 'Thai Pakdee', '#7F8C8D', 0, 1],
      ['รวมพลังประชาชน', 'Ruam Palang Prachachon', '#95A5A6', 0, 1],
      ['เสรีรวมไทย', 'Seri Ruam Thai', '#7F8C8D', 0, 1],
      ['ทางเลือกใหม่', 'Thang Lueak Mai', '#95A5A6', 0, 1],
      ['รวมใจไทย', 'Ruam Jai Thai', '#95A5A6', 0, 1]
    ],
    note: 'ในวงเล็บ = ส.ส. เขต + บัญชีรายชื่อ · กกต. นับครบ 100%',
    noteEn: 'In brackets: constituency + party-list seats · 100% counted'
  },

  turnout: {
    t: 'ผู้มาใช้สิทธิ', tEn: 'Turnout',
    eligible: 52933610, voted: 37807812
  },

  system: {
    t: 'วิธีเลือกตั้ง ส.ส.', tEn: 'How MPs are elected',
    sub: 'กาบัตร 2 ใบ', subEn: 'Two ballots',
    ballots: [
      { t: 'ใบที่ 1 เลือกคน', tEn: 'Ballot 1: a candidate', seats: 400,
        how: 'เขตละ 1 คน ใครได้คะแนนมากที่สุดชนะ', howEn: 'One MP per district. Most votes wins.' },
      { t: 'ใบที่ 2 เลือกพรรค', tEn: 'Ballot 2: a party', seats: 100,
        how: 'แบ่งตามสัดส่วนคะแนนที่แต่ละพรรคได้ทั้งประเทศ', howEn: 'Shared out by each party’s nationwide vote.' }
    ],
    // รัฐธรรมนูญ 2560 (แก้ไข 2564) มาตรา 83, 85, 91, 95, 99, 107, 109, 159
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote',
        v: 'สัญชาติไทย อายุ 18 ปีขึ้นไปในวันเลือกตั้ง', vEn: 'Thai nationals aged 18 or over on election day' },
      { k: 'วาระของสภา', kEn: 'House term',
        v: '4 ปี ครบ ก.พ. 2573 ถ้าไม่ยุบสภาก่อน', vEn: '4 years, to Feb 2030 unless dissolved earlier' },
      { k: 'เลือกนายกฯ', kEn: 'Prime minister',
        v: 'ส.ส. ลงมติ ต้องได้เสียงเกินครึ่งของสภา (19 มี.ค. 2569 อนุทินได้ 293 เสียง)',
        vEn: 'MPs vote; more than half of the House is needed (Anutin won 293 votes on 19 Mar 2026)' },
      { k: 'วุฒิสภา', kEn: 'Senate',
        v: 'ส.ว. 200 คน ผู้สมัครเลือกกันเอง วาระ 5 ปี', vEn: '200 senators, elected by the candidates themselves, 5-year term' }
    ]
  },

  timeline: {
    t: 'เส้นเวลา 2476–2569', tEn: 'Timeline, 1933–2026',
    needs: ['timeline-data.js'],
    legend: 'แท่งสูง = มาใช้สิทธิมาก · สีแท่ง = พรรคที่ได้ที่นั่งมากที่สุด · เส้นตั้ง = รัฐประหารหรือเหตุการณ์ใหญ่',
    legendEn: 'Taller bar = higher turnout · Bar colour = party with the most seats · Line = coup or major event',
    items: function (h) {
      var EN = h.EN, t = h.t;
      // หน้าอังกฤษใช้ ค.ศ. ทั้งการ์ด · คำแปลจากพจนานุกรมกลางยังเป็น พ.ศ.
      var ce = function (s) {
        return s.replace(/\s*(?:of )?B\.E\. ?\d{4}/g, '').replace(/\b2[45]\d\d\b/g, function (y) { return y - 543; });
      };
      var tx = function (s) { return EN ? ce(t(s)) : s; };
      var page = {};   // วันที่เลือกตั้ง → รหัสปีของหน้าแผนที่ (ปีที่มี 2 ครั้งใช้ 2500b, 2535b)
      (window.EYEARS || []).forEach(function (y) { page[y.date] = y.id; });

      return window.TL.map(function (x) {
        var year = EN ? x.ce : x.ce + 543;
        var o = { year: year, date: tx(x.date) };
        if (x.type === 'event') {
          o.kind = 'event';
          o.title = tx(x.title);
          o.sub = tx(x.desc);
        } else if (x.tag === 'void') {
          o.kind = 'void';
          o.title = EN ? 'Election annulled' : 'การเลือกตั้งเป็นโมฆะ';
          o.sub = EN ? 'Annulled by the Constitutional Court, so no MPs took office' : 'ศาลรัฐธรรมนูญวินิจฉัย จึงไม่มี ส.ส. จากครั้งนี้';
        } else {
          o.kind = 'vote';
          o.pct = parseFloat(String(x.turnout).replace('~', ''));
          o.color = x.win ? (window.TL_PARTY || {})[x.win] : null;
          o.title = x.win
            ? (EN ? t(x.win) + ' won the most seats' : 'พรรค' + x.win + 'ได้ที่นั่งมากที่สุด')
            : (EN ? 'Candidates did not run under parties' : 'ผู้สมัครไม่ได้ลงในนามพรรค');
          o.sub = (EN ? 'PM: ' : 'นายกฯ ') + tx(x.pm).replace(' · ', EN ? ', then ' : ' แล้วต่อด้วย ') +
            (EN ? ' · Turnout ' : ' · ใช้สิทธิ ') + (/^~/.test(x.turnout) ? (EN ? 'about ' : 'ราว ') : '') + o.pct + '%';
          if (page[x.date]) {
            o.href = 'index.html?y=' + page[x.date];
            o.hrefText = EN ? 'See ' + year + ' results' : 'ดูผลปี ' + year;
          }
        }
        return o;
      });
    }
  },

  sources: [
    { t: 'ที่นั่งและผู้ใช้สิทธิ: กกต.', tEn: 'Seats and turnout: Election Commission', href: 'https://ectreport69.ect.go.th/' },
    { t: 'วิธีเลือกตั้ง: รัฐธรรมนูญ 2560', tEn: 'Voting rules: 2017 Constitution', href: 'https://th.wikisource.org/wiki/รัฐธรรมนูญแห่งราชอาณาจักรไทย_พุทธศักราช_2560' },
    { t: 'แก้ไขเพิ่มเติม 2564 (บัตร 2 ใบ)', tEn: '2021 amendment (two ballots)', href: 'https://th.wikisource.org/wiki/รัฐธรรมนูญแห่งราชอาณาจักรไทย_แก้ไขเพิ่มเติม_(ฉบับที่_1)_พุทธศักราช_2564' },
    { t: 'ผลโหวตนายกฯ: Thai PBS', tEn: 'Prime minister vote: Thai PBS', href: 'https://www.thaipbs.or.th/news/content/503539' },
    { t: 'พรรคร่วมรัฐบาล: วิกิพีเดีย', tEn: 'Coalition parties: Wikipedia', href: 'https://th.wikipedia.org/wiki/คณะรัฐมนตรีไทย_คณะที่_66' },
    { t: 'รวมไทยสร้างชาติถอนตัว: กรุงเทพธุรกิจ', tEn: 'United Thai Nation leaves: Bangkok Biz News', href: 'https://www.bangkokbiznews.com/politics/1264398' },
    { t: 'ประชาชาติถอนตัว: Thai PBS', tEn: 'Prachachat leaves: Thai PBS', href: 'https://www.thaipbs.or.th/news/content/574315' },
    { t: 'เส้นเวลา: หน้าประวัติของเว็บนี้', tEn: 'Timeline: this site’s History page', href: 'timeline.html' }
  ]
};
