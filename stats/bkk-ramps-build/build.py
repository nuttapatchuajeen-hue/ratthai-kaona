#!/usr/bin/env python3
"""
สร้าง stats/bkk-ramps-data.js — ทางขึ้น-ลงทางด่วน ชื่อบนป้าย ด่านเก็บเงิน และทางแยกต่างระดับ
ให้ชั้น "ทางยกระดับ" ของ stats/bkk-city.html (ใช้ใน stats/bkk-elevated-lines.js)

ที่มา: Overture Maps (transportation/segment + base/infrastructure) ซึ่งรวมจาก OpenStreetMap · ODbL
      อ่านเฉพาะ row group ที่ทับกรอบกรุงเทพฯ ผ่าน HTTP range (~200 MB ไม่ต้องโหลดทั้งโลก)

ใช้:  pip install pyarrow requests
      python3 stats/bkk-ramps-build/build.py [--release 2026-12-16.0] [--cache โฟลเดอร์แคช]

ขั้นตอน
  1. ดึงโครงข่ายถนน class=motorway + ถนนที่แตะกัน 2 ทอด · ด่านเก็บเงินและทางแยกต่างระดับ
  2. ไล่กราฟตามทิศรถวิ่ง: ออกจากสายหลักลงถนนพื้นราบ = ทางลง · จากพื้นราบเข้าสายหลัก = ทางขึ้น · สายหลักถึงสายหลัก = ทางเชื่อม
  3. จับคู่กับ stats/bkk-elevated-data.js ด้วย OSM way id (สีรายสาย ความสูงของหมุด) · ช่วงระดับดินที่ไฟล์นั้นไม่มี เก็บเป็น flats
"""
import argparse, collections, io, json, math, os, re, struct, sys, threading
from concurrent.futures import ThreadPoolExecutor

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
STATS = os.path.dirname(HERE)
S3 = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
BBOX = (100.05, 13.25, 101.20, 14.40)
KX, KY = 108130.0, 110600.0          # เมตรต่อองศา ณ ละติจูด 13.75

# รหัสสาย · ชื่อไทย · ชื่ออังกฤษ · รูปแบบชื่อใน OSM
LINES = [
    ("cmn", "ทางพิเศษเฉลิมมหานคร", "Chaloem Maha Nakhon Expressway", r"เฉลิมมหานคร"),
    ("sr", "ทางพิเศษศรีรัช", "Si Rat Expressway", r"ศรีรัช"),
    ("cr", "ทางพิเศษฉลองรัช", "Chalong Rat Expressway", r"ฉลองรัช"),
    ("s1", "ทางพิเศษสาย S1 (บางนา-อาจณรงค์)", "Bang Na-At Narong Expressway (S1)", r"บางนา-อาจณรงค์"),
    ("bw", "ทางพิเศษบูรพาวิถี", "Burapha Withi Expressway", r"บูรพาวิถี"),
    ("kc", "ทางพิเศษกาญจนาภิเษก (บางพลี-สุขสวัสดิ์)", "Kanchanaphisek Expressway (Bang Phli-Suk Sawat)", r"ทางพิเศษกาญจนาภิเษก"),
    ("r3", "ทางพิเศษพระราม 3-ดาวคะนอง-วงแหวนฯ ตะวันตก", "Rama III-Dao Khanong-Western Ring Road Expressway", r"พระราม ?3 - ดาวคะนอง"),
    ("ur", "ทางพิเศษอุดรรัถยา", "Udon Ratthaya Expressway", r"อุดรรัถยา"),
    ("pr", "ทางพิเศษประจิมรัถยา", "Prachim Ratthaya Expressway", r"ประจิมรัถยา"),
    ("dmt", "ดอนเมืองโทลล์เวย์ (ทางยกระดับอุตราภิมุข)", "Don Mueang Tollway (Uttaraphimuk)", r"อุตราภิมุข"),
    ("m5", "มอเตอร์เวย์ 5 (รังสิต-บางปะอิน)", "Motorway 5 (Rangsit-Bang Pa-in)", r"หมายเลข 5"),
    ("m6", "มอเตอร์เวย์ 6 (บางปะอิน-นครราชสีมา)", "Motorway 6 (Bang Pa-in-Nakhon Ratchasima)", r"บางปะอิน-นครราชสีมา"),
    ("m7", "มอเตอร์เวย์ 7 (กรุงเทพฯ-ชลบุรี-พัทยา)", "Motorway 7 (Bangkok-Chon Buri-Pattaya)", r"กรุงเทพฯ-ชลบุรี|ชลบุรี-พัทยา|พัทยา-ชลบุรี"),
    ("m8", "มอเตอร์เวย์ 8 (นครปฐม-ชะอำ)", "Motorway 8 (Nakhon Pathom-Cha-am)", r"นครปฐม-ชะอำ"),
    ("m9", "มอเตอร์เวย์ 9 (ถนนกาญจนาภิเษก)", "Motorway 9 (Kanchanaphisek Ring Road)", r"ถนนกาญจนาภิเษก"),
    ("m81", "มอเตอร์เวย์ 81 (บางใหญ่-กาญจนบุรี)", "Motorway 81 (Bang Yai-Kanchanaburi)", r"บางใหญ่-กาญจนบุรี"),
    ("m82", "มอเตอร์เวย์ 82 (บางขุนเทียน-บ้านแพ้ว)", "Motorway 82 (Bang Khun Thian-Ban Phaeo)", r"บางขุนเทียน-บ้านแพ้ว"),
]


def line_of(name):
    for i, l in enumerate(LINES):
        if name and re.search(l[3], name):
            return i
    return -1


# ------------------------------------------------------------------ โหลดจาก Overture
_loc = threading.local()


def rng(key, a, b):
    if not hasattr(_loc, "s"):
        _loc.s = requests.Session()
    for t in range(4):
        try:
            r = _loc.s.get(S3 + key, headers={"Range": "bytes=%d-%d" % (a, b)}, timeout=60)
            r.raise_for_status()
            return r.content
        except requests.RequestException:
            if t == 3:
                raise


def listing(prefix):
    r = requests.get(S3 + "?list-type=2&max-keys=1000&prefix=" + prefix, timeout=60)
    r.raise_for_status()
    return [(k, int(s)) for k, s in re.findall(r"<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>", r.text, re.S)]


class Sparse(io.RawIOBase):
    """ไฟล์จำลองที่มีเฉพาะช่วงไบต์ที่ดึงมาแล้ว — ส่งให้ pyarrow อ่านเหมือนไฟล์เต็ม"""

    def __init__(self, size, parts):
        self.size, self.parts, self.p = size, sorted(parts), 0

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.p

    def seek(self, o, w=0):
        self.p = o if w == 0 else self.p + o if w == 1 else self.size + o
        return self.p

    def read(self, n=-1):
        n = self.size - self.p if n is None or n < 0 else n
        for a, d in self.parts:
            if a <= self.p and self.p + n <= a + len(d):
                out = d[self.p - a:self.p - a + n]
                self.p += n
                return bytes(out)
        raise IOError("ช่วง %d+%d ยังไม่ได้ดึง" % (self.p, n))


def overlap(rg):
    st = {}
    for i in range(rg.num_columns):
        c = rg.column(i)
        if c.path_in_schema.startswith("bbox."):
            st[c.path_in_schema[5:]] = c.statistics
    return (st["xmin"].min <= BBOX[2] and st["xmax"].max >= BBOX[0]
            and st["ymin"].min <= BBOX[3] and st["ymax"].max >= BBOX[1])


def footer(item):
    key, size = item
    tail = rng(key, size - 1500000, size - 1)
    n = struct.unpack("<I", tail[-8:-4])[0] + 8
    if n > len(tail):
        tail = rng(key, size - n, size - 1)
    md = pq.read_metadata(Sparse(size, [(size - len(tail), tail)]))
    return key, size, tail, md, [g for g in range(md.num_row_groups) if overlap(md.row_group(g))]


def fetch(prefix, columns):
    tabs = []
    with ThreadPoolExecutor(8) as ex:
        for key, size, tail, md, groups in [f for f in ex.map(footer, listing(prefix)) if f[4]]:
            spans = []
            for g in groups:
                rg = md.row_group(g)
                for i in range(rg.num_columns):
                    c = rg.column(i)
                    if c.path_in_schema.split(".")[0] in columns:
                        a = min(x for x in (c.dictionary_page_offset, c.data_page_offset) if x)
                        spans.append((a, a + c.total_compressed_size))
            spans.sort()
            merged = []
            for a, b in spans:
                if merged and a - merged[-1][1] < 1 << 18:
                    merged[-1][1] = max(merged[-1][1], b)
                else:
                    merged.append([a, b])
            data = ex.map(lambda s: (s[0], rng(key, s[0], s[1] - 1)), merged)
            pf = pq.ParquetFile(Sparse(size, list(data) + [(size - len(tail), tail)]))
            tabs.append(pf.read_row_groups(groups, columns=columns))
    tb = pa.concat_tables(tabs)
    bb = tb["bbox"].combine_chunks()
    keep = pc.and_(pc.and_(pc.less_equal(bb.field("xmin"), BBOX[2]), pc.greater_equal(bb.field("xmax"), BBOX[0])),
                   pc.and_(pc.less_equal(bb.field("ymin"), BBOX[3]), pc.greater_equal(bb.field("ymax"), BBOX[1])))
    return tb.filter(keep).combine_chunks()


# --------------------------------------------------------------------- โครงข่าย
SKIP_CLASS = {"footway", "steps", "path", "cycleway", "pedestrian", "track", "bridleway", "unknown"}


def linestring(b):
    e = "<" if b[0] == 1 else ">"
    n = struct.unpack(e + "I", b[5:9])[0]
    c = struct.unpack(e + "%dd" % (2 * n), b[9:9 + 16 * n])
    return [(c[2 * i] * KX, c[2 * i + 1] * KY) for i in range(n)]


def heading(rules):
    """1 = ทางเดียวตามเส้น · -1 = สวนเส้น · 0 = สองทาง (เงื่อนไขเฉพาะรถบางชนิด/บางเวลาไม่นับ)"""
    for a in rules or []:
        w = a.get("when") or {}
        if a["access_type"] == "denied" and w.get("heading") and not any(w.get(k) for k in ("mode", "vehicle", "using", "during", "recognized")):
            return 1 if w["heading"] == "backward" else -1
    return 0


class Seg:
    def __init__(self, r):
        n = r["names"] or {}
        self.id, self.cls, self.link = r["id"], r["class"], r["subclass"] == "link"
        self.name, self.en = n.get("primary"), dict(n.get("common") or []).get("en")
        self.flags = {v for f in r["road_flags"] or [] for v in f["values"] or []}
        self.dest = r["destinations"] or []
        self.ways = [int(m.group(1)) for s in r["sources"] or [] for m in [re.match(r"w(\d+)@", s.get("record_id") or "")] if m]
        self.osm = any(s["dataset"] == "OpenStreetMap" for s in r["sources"] or [])
        g, at, way = linestring(r["geometry"]), [(c["at"], c["connector_id"]) for c in r["connectors"] or []], heading(r["access_restrictions"])
        if way < 0:                      # กลับเส้นให้ชี้ตามทิศรถวิ่งเสมอ
            g, at = g[::-1], [(1 - a, c) for a, c in at]
        self.g, self.at, self.oneway = g, sorted(at), way != 0
        self.cum = [0.0]
        for a, b in zip(g, g[1:]):
            self.cum.append(self.cum[-1] + math.dist(a, b))
        self.len = self.cum[-1]
        self.motor = self.cls == "motorway" and not self.flags & {"is_under_construction"}

    def point(self, f):
        t = f * self.len
        for i in range(1, len(self.g)):
            if self.cum[i] >= t or i == len(self.g) - 1:
                u = (t - self.cum[i - 1]) / ((self.cum[i] - self.cum[i - 1]) or 1)
                a, b = self.g[i - 1], self.g[i]
                return a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u

    def edges(self):
        for (x, a), (y, b) in zip(self.at, self.at[1:]):
            if a != b:
                yield a, b, (y - x) * self.len
                if not self.oneway:
                    yield b, a, (y - x) * self.len


def load_network(release):
    tb = fetch("release/%s/theme=transportation/type=segment/" % release,
               ["id", "names", "subtype", "class", "subclass", "connectors", "road_flags", "access_restrictions",
                "destinations", "sources", "geometry", "bbox"])
    tb = tb.filter(pc.equal(tb["subtype"], "road")).combine_chunks()
    con = tb["connectors"].combine_chunks()
    row, cid = pc.list_parent_indices(con).cast(pa.int64()), pc.list_flatten(con).field("connector_id")
    near = pc.equal(tb["class"], "motorway").combine_chunks()
    for _ in range(2):                   # มอเตอร์เวย์ → ถนนที่แตะ → ถนนที่แตะต่ออีกทอด (ไว้หาชื่อถนนให้ซอย/ทางบริการไร้ชื่อ)
        mine = pc.unique(cid.filter(near.take(row)))
        hit = pc.unique(row.filter(pc.is_in(cid, value_set=mine)))
        near = pc.is_in(pa.array(range(tb.num_rows), pa.int64()), value_set=hit)
    segs = [Seg(r) for r in tb.filter(near).to_pylist()]
    return [s for s in segs if s.osm]


def load_points(release):
    tb = fetch("release/%s/theme=base/type=infrastructure/" % release, ["id", "names", "class", "geometry", "bbox"])
    out = {"toll_booth": [], "motorway_junction": []}
    for r in tb.filter(pc.is_in(tb["class"], value_set=pa.array(list(out)))).to_pylist():
        n = r["names"] or {}
        if n.get("primary"):
            b = r["bbox"]
            out[r["class"]].append((n["primary"], dict(n.get("common") or []).get("en"),
                                    (b["xmin"] + b["xmax"]) / 2 * KX, (b["ymin"] + b["ymax"]) / 2 * KY))
    return out


# ------------------------------------------------------- ชั้นทางยกระดับเดิมของหน้า
class Elevated:
    """ความสูงของพื้นทาง ณ จุดใด ๆ จาก bkk-elevated-data.js"""

    def __init__(self):
        s = open(os.path.join(STATS, "bkk-elevated-data.js"), encoding="utf-8").read()
        d = json.loads(s[s.index("{", s.index("BKK_ELEVATED")):s.rindex("}") + 1])
        self.date, self.ways, self.grid, self.lanes = d["date"], {}, collections.defaultdict(list), collections.defaultdict(list)
        for r in d["roads"]:
            cls = d["classes"][r["c"]]
            motor = cls.startswith("motorway")
            if motor:
                self.ways[r["i"]] = d["strings"][r["n"]] if r["n"] >= 0 and cls == "motorway" else None
                if not r.get("u") and r["n"] >= 0 and cls == "motorway":
                    self.lanes[line_of(d["strings"][r["n"]])].append(r["l"])
            x = y = h = 0
            pts = []
            for i in range(0, len(r["p"]), 3):
                x, y, h = x + r["p"][i], y + r["p"][i + 1], h + r["p"][i + 2]
                pts.append((x / 1e6 * KX, y / 1e6 * KY, h / 10))
            for a, b in zip(pts, pts[1:]):
                n = max(1, int(math.dist(a[:2], b[:2]) // 20))
                for k in range(n + 1):
                    c = (int((a[0] + (b[0] - a[0]) * k / n) // 25), int((a[1] + (b[1] - a[1]) * k / n) // 25))
                    self.grid[c].append((a, b, motor))

    def near(self, x, y, ux=0, uy=0, motor=None):
        """(ระยะ, ความสูง) ของพื้นทางที่ใกล้สุดซึ่งวิ่งทิศเดียวกัน"""
        best = (1e9, 0)
        cx, cy = int(x // 25), int(y // 25)
        for gx in (cx - 1, cx, cx + 1):
            for gy in (cy - 1, cy, cy + 1):
                for a, b, m in self.grid.get((gx, gy), ()):
                    if motor is not None and m != motor:
                        continue
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    n = math.hypot(dx, dy) or 1
                    if (ux or uy) and (dx * ux + dy * uy) / n < 0.9:
                        continue
                    t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (n * n)))
                    d = math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
                    if d < best[0]:
                        best = (d, a[2] + (b[2] - a[2]) * t)
        return best


# ------------------------------------------------------------------------- กราฟ
DIGITS = str.maketrans("๐๑๒๓๔๕๖๗๘๙", "0123456789")
TYPO = {"ลาดกระบาง": "ลาดกระบัง", "บ้านบืง": "บ้านบึง", "(จันท์ ": "(จันทน์ "}     # พิมพ์ผิดในต้นทาง


def clean_sign(v):
    v = re.sub(r"\s+", " ", v.translate(DIGITS)).strip(" -·")
    for a, b in TYPO.items():
        v = v.replace(a, b)
    v = re.sub(r"^ถ\.\s*|^ถนน\s+", "ถนน", v)
    v = re.sub(r"^อำเภอ\s*", "อ.", v)
    v = re.sub(r"\s*-\s*", "-", v)
    return re.sub(r"\s*\(", " (", v)


class English:
    """ชื่ออังกฤษ: ใช้ของ OSM ก่อน ถ้าไม่มีประกอบจากคำใน names-en.json"""
    ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]
    RULES = [(r"^(?:ชุมทาง)?ต่างระดับ(.+)$", "%s Interchange"), (r"^แยก(?:ทาง)?ด่วน(?:ถนน)?(.+)$", "%s Interchange"), (r"^ด่านฯ (.+)$", "%s Toll Plaza"),
             (r"^ถนน((?:(?!-ถนน).)+)$", "%s Road"), (r"^อ\.(.+)$", "%s District"), (r"^ซอย(.+)$", "Soi %s")]

    def __init__(self):
        self.words = json.load(open(os.path.join(HERE, "names-en.json"), encoding="utf-8"))
        self.missing = set()

    def part(self, v):
        v = v.strip()
        if v in self.words:
            return self.words[v]
        if not re.search("[ก-๙]", v):
            return v
        m = re.match(r"^พระราม(?:ที่)? ?(\d+)$", v)
        if m and int(m.group(1)) <= 10:
            return "Rama " + self.ROMAN[int(m.group(1))]
        m = re.match(r"^(.+?) \((.+)\)$", v)
        if m:
            a, b = self.part(m.group(1)), self.part(m.group(2))
            return a and b and "%s (%s)" % (a, b)
        for pat, out in self.RULES:
            m = re.match(pat, v)
            if m:
                a = self.part(m.group(1))
                return a and out % a
        if "-" in v:
            q = [self.part(k) for k in v.split("-")]
            return "-".join(q) if all(q) else None
        return None

    def __call__(self, v):
        en = self.part(v)
        if en is None:
            self.missing.add(v)
        return en or ""


def clean_toll(v):
    return re.sub(r"^ด่าน(ฯ|เก็บค่าผ่านทางพิเศษ)?\s*", "ด่านฯ ", v.translate(DIGITS)).strip()


class Graph:
    def __init__(self, segs):
        self.main_out, self.main_in, self.link_out, self.link_in, self.ground, self.pos = (collections.defaultdict(list) for _ in range(6))
        self.sign = collections.defaultdict(list)
        self.line = {}
        for s in segs:
            for f, c in s.at:
                if c not in self.pos:
                    self.pos[c] = s.point(f)
                if s.cls != "motorway" and s.cls not in SKIP_CLASS:
                    self.ground[c].append(s)
            if s.motor:
                for a, b, d in s.edges():
                    (self.link_out if s.link else self.main_out)[a].append((b, s, d))
                    (self.link_in if s.link else self.main_in)[b].append((a, s, d))
            for d in s.dest:             # ป้ายอยู่บนถนนก่อนถึงทางแยก แต่ชี้ไปทาง to_segment
                for l in d["labels"] or []:
                    for v in re.split(r"[|;]", l["value"]):
                        ref = l["type"].endswith("route_ref")
                        v = clean_sign(v)
                        if not v or v.startswith("AH") or re.search(r"กลับรถ|ชั่งน้ำหนัก|ช่อง \d|U-Turn", v):
                            continue
                        v = "#" + v if ref else v
                        if v not in self.sign[d["to_segment_id"]]:
                            self.sign[d["to_segment_id"]].append(v)
        self.nodes = set(self.main_out) | set(self.main_in)
        self.name_lines(segs)

    def name_lines(self, segs):
        main = [s for s in segs if s.motor and not s.link]
        for s in main:
            self.line[s.id] = line_of(s.name)
        for _ in range(4):               # ช่วงไร้ชื่อ → เอาชื่อจากช่วงที่ต่อกัน
            for s in main:
                if self.line[s.id] < 0:
                    c = collections.Counter(self.line[q.id] for _, n in s.at for _, q, _ in self.main_out[n] + self.main_in[n] if self.line[q.id] >= 0)
                    if c:
                        self.line[s.id] = c.most_common(1)[0][0]
        # ทางเชื่อม: สีตามสายที่เพิ่งออกมา ถ้ามาจากถนนพื้นราบ = สีตามสายที่กำลังจะเข้า
        up, down = {}, {}
        for got, start, step in ((up, self.link_out, 0), (down, self.link_in, 1)):
            queue = collections.deque()
            for n in self.nodes:
                for m, s, _ in start.get(n, ()):
                    if s.id not in got:
                        got[s.id] = self.node_line(n)
                        queue.append((m, got[s.id]))
            seen = set()
            while queue:
                n, li = queue.popleft()
                if n in seen or n in self.nodes:
                    continue
                seen.add(n)
                for m, s, _ in start.get(n, ()):
                    got.setdefault(s.id, li)
                    queue.append((m, got[s.id]))
        for s in segs:
            if s.motor and s.link:
                self.line[s.id] = up.get(s.id, down.get(s.id, -1))

    def node_line(self, n):
        c = collections.Counter(self.line[s.id] for _, s, _ in self.main_out.get(n, []) + self.main_in.get(n, []))
        return c.most_common(1)[0][0] if c else -1

    def follow(self, n, seg):
        """ไล่ทางเชื่อมไปข้างหน้าจากจุด n → (จุดที่เข้าสายหลัก, จุดที่ลงถนนพื้นราบ, ช่วงที่ผ่านตามลำดับ)"""
        merges, ends, path, seen, queue = [], [], [seg], {n}, collections.deque([n])
        while queue:
            n = queue.popleft()
            if n in self.nodes:
                merges.append(n)
                continue
            out = self.link_out.get(n, ())
            if not out:
                ends.append(n)
            for m, s, _ in out:
                if s not in path:
                    path.append(s)
                if m not in seen:
                    seen.add(m)
                    queue.append(m)
        return merges, ends, path

    def road(self, n):
        """ชื่อถนนพื้นราบที่จุด n — ถ้าแตะซอยไร้ชื่อ เดินต่ออีกไม่เกิน 400 ม. หาถนนที่มีชื่อ"""
        seen, queue = {n}, collections.deque([(n, 0.0)])
        while queue:
            n, d = queue.popleft()
            named = [s for s in self.ground.get(n, ()) if s.name]
            if named:
                named.sort(key=lambda s: (s.link, s.cls == "service"))
                return named[0].name, named[0].en
            for s in self.ground.get(n, ()):
                f0 = next(f for f, c in s.at if c == n)
                for f, c in s.at:
                    if c not in seen and d + abs(f - f0) * s.len < 400:
                        seen.add(c)
                        queue.append((c, d + abs(f - f0) * s.len))
        return None


# ------------------------------------------------------------------------ เขียนไฟล์
def simplify(p, tol):
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy) or 1
    i, m = max(((i, abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) / n if n > 1 else math.dist(q, a)) for i, q in enumerate(p[1:-1], 1)), key=lambda t: t[1])
    return simplify(p[:i + 1], tol)[:-1] + simplify(p[i:], tol) if m > tol else [a, b]


def micro(x, y):
    return round(x / KX * 1e6), round(y / KY * 1e6)


class Table:
    """ตารางข้อความ [ไทย, อังกฤษ] ไม่ซ้ำ"""

    def __init__(self):
        self.rows, self.ix = [], {}

    def add(self, th, en=None):
        if th not in self.ix:
            self.ix[th] = len(self.rows)
            self.rows.append([th, en or ""])
        elif en and not self.rows[self.ix[th]][1]:
            self.rows[self.ix[th]][1] = en
        return self.ix[th]


def build(segs, points, elev, english):
    g, text, ramps, at_node = Graph(segs), Table(), [], collections.defaultdict(list)
    tolls = [(clean_toll(n), en, x, y) for n, en, x, y in points["toll_booth"]]
    joints = [(n.translate(DIGITS), en, x, y) for n, en, x, y in points["motorway_junction"]]

    def word(th, en=None):
        return text.add(th, en or english(th))

    def signs(path, first):
        out = []
        for s in ([path[0]] if first and g.sign.get(path[0].id) else path):
            for v in g.sign.get(s.id, ()):
                if v not in out:
                    out.append(v)
        return [text.add(v) if v[0] == "#" else word(v) for v in out]

    def toll(path):
        c = collections.Counter()
        for n, en, x, y in tolls:
            if any(min(math.dist((x, y), q) for q in s.g) < 60 and min(seg_dist(x, y, a, b) for a, b in zip(s.g, s.g[1:])) < 9 for s in path):
                c[(n, en)] += 1
        return word(*c.most_common(1)[0][0]) if c else -1

    def add(kind, node, path, line, line2, road, extra):
        x, y = g.pos[node]
        s = path[0]
        ux, uy = s.g[1][0] - s.g[0][0], s.g[1][1] - s.g[0][1]
        n = math.hypot(ux, uy) or 1
        d, h = elev.near(x, y, ux / n, uy / n)
        lon, lat = micro(x, y)
        ways = []
        for q in path:
            for w in q.ways:
                if w in elev.ways and elev.ways[w] is None and w not in ways:
                    ways.append(w)
        r = [kind, lon, lat, round((h if d < 9 else 0) * 10), line, line2, road, toll(path), signs(path, kind != 0), ways[:12], s.ways[0]] + extra
        at_node[node].append(len(ramps))
        ramps.append(r)

    # ทางลง (1) และทางเชื่อมระหว่างสาย (2) — แยกออกจากสายหลัก
    for n in sorted(g.nodes, key=lambda k: g.pos[k]):
        for m, s, _ in g.link_out.get(n, ()):
            merges, ends, path = g.follow(m, s)
            ends = [e for e in ends if g.ground.get(e)]
            jn = next((word(j[0], j[1]) for j in joints if math.dist(g.pos[n], j[2:]) < 6 and re.search("[ก-๙]", j[0])), -1)
            here = g.node_line(n)
            if ends:
                rd = [r for r in map(g.road, ends) if r]
                rd = list(dict.fromkeys(rd))[:2]
                if not rd and not g.sign.get(s.id) and all(q.cls == "service" for e in ends for q in g.ground[e]):
                    continue                 # จุดพักรถ/ลานจอดของด่าน ไม่ใช่ทางลง
                add(1, n, path, here, g.node_line(merges[0]) if merges else -1, [word(*r) for r in rd], [jn])
            elif merges:
                to = next((k for k, _ in collections.Counter(g.node_line(k) for k in merges).most_common() if k != here), here)
                if to != here:
                    add(2, n, path, here, to, [], [jn])
                elif any(v.startswith("ถนน") for q in path for v in g.sign.get(q.id, ())):
                    add(1, n, path, here, -1, [], [jn])      # ลงผ่านทางขนานที่ OSM ลากกลับเข้าสายเดิม แต่ป้ายบอกชื่อถนน
    # ทางขึ้น (0) — ต้นทางเป็นถนนพื้นราบ ปลายทางเข้าสายหลัก
    for n in sorted(set(g.link_out) - g.nodes, key=lambda k: g.pos[k]):
        if g.link_in.get(n) or not g.ground.get(n):
            continue
        for m, s, _ in g.link_out[n]:
            merges, ends, path = g.follow(m, s)
            if not merges:
                continue
            rd = g.road(n)
            if not rd and all(q.cls == "service" for q in g.ground[n]) and toll(path) < 0:
                continue
            # ทางลงถัดไปบนสายหลัก (ไล่ตามระยะทางจริง ไม่เกิน 30 กม.)
            heap, seen, nxt = [(0.0, k) for k in merges], set(), []
            while heap and len(nxt) < 4:
                heap.sort()
                d, k = heap.pop(0)
                if k in seen or d > 30000:
                    continue
                seen.add(k)
                nxt += [[r, round(d / 100)] for r in at_node.get(k, ()) if ramps[r][0] == 1]
                heap += [(d + w, q) for q, _, w in g.main_out.get(k, ())]
            add(0, n, path, g.node_line(merges[0]), -1, [word(*rd)] if rd else [], [-1, nxt[:4]])
    return g, text, ramps, joints


def seg_dist(x, y, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / ((dx * dx + dy * dy) or 1)))
    return math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)


def flats(g, segs, elev):
    """ช่วงระดับดินของทางด่วน (ชั้นทางยกระดับเดิมเก็บเฉพาะสะพาน) → [สาย, เป็นทางเชื่อม, เลน, พิกัดเดลต้า]"""
    out = []
    lanes = {k: sorted(v)[len(v) // 2] for k, v in elev.lanes.items()}
    for s in segs:
        if not s.motor or "is_tunnel" in s.flags or g.line.get(s.id, -1) < 0:
            continue
        run, runs = [], []
        for a, b in zip(s.g, s.g[1:]):
            n = math.dist(a, b)
            if n < 0.3:
                continue
            k = max(1, round(n / 14))
            for i in range(k):
                f0, f1 = i / k, (i + 1) / k
                p, q = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (f0, f1)]
                d, _ = elev.near((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (b[0] - a[0]) / n, (b[1] - a[1]) / n, True)
                if d > 5:
                    run = run + [q] if run else [p, q]
                elif run:
                    runs.append(run)
                    run = []
        if run:
            runs.append(run)
        for r in runs:
            if sum(math.dist(a, b) for a, b in zip(r, r[1:])) < 25:
                continue
            pts, d, last = [micro(*q) for q in simplify(r, 0.9)], [], (0, 0)
            for q in pts:
                d += [q[0] - last[0], q[1] - last[1]]
                last = q
            li = g.line[s.id]
            out.append([li, 1 if s.link else 0, 1 if s.link else lanes.get(li, 3), d])
    return out


def junctions(joints, g, elev, english):
    """จุดวางป้ายชื่อทางแยกต่างระดับ — รวมจุดแยกชื่อเดียวกันที่อยู่ใกล้กันเป็นป้ายเดียว"""
    groups = []
    for name, en, x, y in joints:
        if not re.match(r"^(ชุมทาง|ต่างระดับ|แยก)", name):
            continue
        hit = next((q for q in groups if q[0] == name and math.dist((q[2] / q[4], q[3] / q[4]), (x, y)) < 2500), None)
        if hit:
            hit[1], hit[2], hit[3], hit[4] = hit[1] or en, hit[2] + x, hit[3] + y, hit[4] + 1
            hit[5] = max(hit[5], elev.near(x, y)[1])
        else:
            groups.append([name, en, x, y, 1, elev.near(x, y)[1]])
    return [[n, en or english(n), *micro(x / c, y / c), round(h * 10), 0 if re.match("ชุมทาง|ต่างระดับ", n) else 1] for n, en, x, y, c, h in groups]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", default="2026-12-16.0")
    ap.add_argument("--cache", help="เก็บโครงข่ายที่ดึงแล้วไว้ใช้ซ้ำ (pickle)")
    o = ap.parse_args()
    import pickle
    cache = o.cache and os.path.join(o.cache, "net-%s.pkl" % o.release)
    if cache and os.path.exists(cache):
        segs, points = pickle.load(open(cache, "rb"))
    else:
        segs, points = load_network(o.release), load_points(o.release)
        if cache:
            pickle.dump((segs, points), open(cache, "wb"))
    elev, english = Elevated(), English()
    g, text, ramps, joints = build(segs, points, elev, english)
    ways = collections.defaultdict(collections.Counter)      # OSM way → สาย (Overture หั่น/รวม way จึงโหวตเสียงข้างมาก)
    for s in segs:
        if s.motor and g.line.get(s.id, -1) >= 0:
            for w in s.ways:
                if w in elev.ways:
                    ways[w][g.line[s.id]] += 1
    wl = {w: c.most_common(1)[0][0] for w, c in ways.items()}
    wl.update({w: line_of(n) for w, n in elev.ways.items() if n and line_of(n) >= 0})
    ids = sorted(wl)
    pos = {w: i for i, w in enumerate(ids)}
    for r in ramps:
        r[9] = [pos[w] for w in r[9] if w in pos]
    data = {
        "v": 1, "date": o.release.split(".")[0], "elevated": elev.date,
        "source": "OpenStreetMap contributors (ODbL) ผ่าน Overture Maps " + o.release,
        "lines": [[l[0], l[1], l[2]] for l in LINES], "text": text.rows,
        "way": [b - a for a, b in zip([0] + ids, ids)], "wayLine": [wl[w] for w in ids],
        "ramps": ramps, "junctions": junctions(joints, g, elev, english), "flats": flats(g, segs, elev),
    }
    if english.missing:
        print("ยังไม่มีชื่ออังกฤษ (เพิ่มใน names-en.json):", " | ".join(sorted(english.missing)))
    path = os.path.join(STATS, "bkk-ramps-data.js")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* ทางขึ้น-ลงทางด่วน ชื่อบนป้าย ด่าน และทางแยกต่างระดับ — สร้างด้วย stats/bkk-ramps-build/build.py (Overture %s)\n"
                "   ข้อมูล © OpenStreetMap contributors (ODbL) ผ่าน Overture Maps Foundation · พิกัด ×1e6 องศา ความสูง ×10 ม.\n"
                "   ramps: [ชนิด 0ขึ้น 1ลง 2เชื่อมสาย, lon, lat, สูง, สาย, สายปลายทาง, [ถนน], ด่าน, [ป้าย], [ลำดับ way], OSM way, ชื่อทางแยก, [[ทางลงถัดไป, ระยะ×100 ม.]]]\n"
                "   junctions: [ไทย, อังกฤษ, lon, lat, สูง, 0ต่างระดับ 1แยกลงถนน] · flats: [สาย, เป็นทางเชื่อม, เลน, พิกัดผลต่าง] */\n" % o.release)
        f.write("window.BKK_RAMPS=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    c = collections.Counter(r[0] for r in ramps)
    print("ทางขึ้น %d · ทางลง %d · ทางเชื่อม %d · ทางแยก %d · ช่วงระดับดิน %d · way %d · %.0f KB" % (
        c[0], c[1], c[2], len(data["junctions"]), len(data["flats"]), len(ids), os.path.getsize(path) / 1024))


if __name__ == "__main__":
    main()
