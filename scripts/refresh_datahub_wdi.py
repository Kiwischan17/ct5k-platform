"""Refresh verified WDI snapshots. Run from repository root; no third-party packages."""
import concurrent.futures as cf
import datetime as dt
import json
import math
import pathlib
import re
import sys
import time
import urllib.parse as u
import urllib.request as req

ROOT = pathlib.Path(__file__).resolve().parents[1]
REG = ROOT / "frontend/src/features/datasets/registry"
MANIFEST = ROOT / "scripts/datahub-wdi.json"
BASE = "https://api.worldbank.org/v2/"
START = 2010
END = dt.date.today().year

def get(url):
    for attempt in range(3):
        try:
            with req.urlopen(req.Request(url, headers={"User-Agent":"CT5K DataHub/1.0","Accept":"application/json"}), timeout=25) as response:
                return json.load(response)
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

def dump(path, value):
    payload = json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(payload, encoding="utf-8")
    tmp.replace(path)

def fetch(entry):
    code = entry["code"]
    query = u.urlencode({"format":"json","source":2,"date":f"{START}:{END}","per_page":100})
    url = BASE + "country/VNM/indicator/" + code + "?" + query
    data = get(url)
    assert isinstance(data,list) and len(data)==2 and isinstance(data[1],list), "Invalid API response"
    header, observations = data
    assert int(header["pages"]) == 1, "Unexpected pagination"
    rows = []
    seen = set()
    for item in observations:
        assert item["indicator"]["id"] == code and item["countryiso3code"] == "VNM", "Wrong series/country"
        year = int(item["date"])
        assert START <= year <= END and year not in seen, "Duplicate/invalid year"
        seen.add(year)
        value = item["value"]
        if value is None:
            continue
        assert type(value) in (int,float) and math.isfinite(value), "Non-numeric value"
        rows.append({"country":"Việt Nam","year":year,"value":value,"sourceCell":f"{code} / VNM / {year}"})
    rows.sort(key=lambda r:r["year"])
    assert rows, "No published observations"
    info = get(BASE+"indicator/"+code+"?format=json&source=2")
    assert isinstance(info,list) and len(info)==2 and info[1], "Missing indicator definition"
    definition = next((x for x in info[1] if x["id"]==code and str(x["source"]["id"])=="2"),None)
    assert definition is not None, "Not WDI"
    ident = "wdi-"+code.lower().replace(".","-")
    years = [r["year"] for r in rows]
    notes = ["Chỉ lấy các quan sát có giá trị do API công bố. Năm thiếu không được nội suy.", "Phân loại CSA 2.1 do CT5K gán. WDI có thể hiệu chỉnh chuỗi lịch sử.", "Định nghĩa gốc: "+str(definition.get("sourceNote","")), "Nguồn gốc của chỉ tiêu: "+str(definition.get("sourceOrganization",""))]
    meta = {"id":ident,"title":entry["title"],"description":entry["title"]+" tại Việt Nam, dữ liệu WDI.","csaCodes":[entry["csa"]],"csaVersion":"2.1","topicPath":[],"indicators":[entry["title"]],"geography":["Việt Nam"],"frequency":"Hàng năm","years":years,"source":"World Bank – World Development Indicators","sourceFile":code,"sheet":code,"unit":entry["unit"],"sourceUrl":url,"sourcePage":"https://data.worldbank.org/indicator/"+code+"?locations=VN","tableCode":code,"notes":notes,"publicNotes":["Dữ liệu công bố qua WDI; có thể được hiệu chỉnh. Năm không có số liệu được bỏ trống, không thay bằng 0."],"columns":[{"key":"country","label":"Quốc gia","role":"dimension"},{"key":"year","label":"Năm","role":"time"},{"key":"value","label":entry["title"],"role":"value"},{"key":"sourceCell","label":"Mã quan sát nguồn","role":"source"}],"rowCount":len(rows)}
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}",str(header.get("lastupdated",""))):
        meta["updated"]=header["lastupdated"]
    folder=REG/ident
    folder.mkdir(parents=True, exist_ok=True)
    dump(folder/"rows.json",rows)
    dump(folder/"metadata.json",meta)
    return ident,len(rows)

def main():
    entries=json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert len({e["code"] for e in entries})==len(entries)
    valid=set(re.findall(r'^  "(\d+)":', (ROOT/"frontend/src/features/datasets/csa.ts").read_text(encoding="utf-8"),re.M))
    assert all(e["csa"] in valid for e in entries), "Unknown CSA code"
    ok=[];failed=[]
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        futures={pool.submit(fetch,e):e for e in entries}
        for f in cf.as_completed(futures):
            try:
                ident,count=f.result();ok.append((ident,count));print("OK",ident,count,flush=True)
            except Exception as exc:
                failed.append((futures[f]["code"],str(exc)));print("SKIP",*failed[-1],flush=True)
    print(f"Verified {len(ok)}/{len(entries)} datasets; {sum(x[1] for x in ok)} observations; {len(failed)} skipped")
    if not ok:
        sys.exit(1)

if __name__=="__main__":
    main()
