"""CT5K M2 API. No uploaded files or observations are persisted."""
import base64
import csv
import io
import math
import os
import re
from urllib.parse import urlparse
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from scipy import stats

app = FastAPI(title="CT5K Analytics API", version="0.1.0")
origins = os.getenv("CT5K_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in origins if x.strip()], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class SheetsInput(BaseModel):
    url: str = Field(max_length=2048)
    gid: str = Field(default="0", pattern=r"^\d{1,20}$")
    range: str = Field(default="", max_length=40)

class PairInput(BaseModel):
    pairs: list[tuple[float, float]] = Field(min_length=3, max_length=50000)

@app.get("/health")
def health():
    return {"status": "ok", "module": "m2"}

@app.post("/api/m2/sheets")
async def import_sheets(data: SheetsInput):
    return await fetch_sheet_export(data, False)

@app.post("/api/m2/sheets/workbook")
async def import_workbook(data: SheetsInput):
    return await fetch_sheet_export(data, True)

async def fetch_sheet_export(data: SheetsInput, workbook: bool):
    parsed = urlparse(data.url)
    match = re.match(r"^/spreadsheets/d/([A-Za-z0-9_-]{15,150})(?:/|$)", parsed.path)
    if parsed.scheme != "https" or parsed.hostname != "docs.google.com" or not match:
        raise HTTPException(400, "URL phải là liên kết Google Sheets hợp lệ.")
    if data.range and not re.fullmatch(r"[A-Za-z]{1,3}[1-9]\d{0,6}(?::[A-Za-z]{1,3}[1-9]\d{0,6})?", data.range):
        raise HTTPException(400, "Vùng dữ liệu không hợp lệ, ví dụ A1:F200.")
    url = "https://docs.google.com/spreadsheets/d/" + match.group(1) + "/export"
    params = {"format": "xlsx"} if workbook else {"format": "csv", "gid": data.gid}
    if data.range and not workbook:
        params["range"] = data.range
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=False) as client:
            for _ in range(4):
                async with client.stream("GET", url, params=params) as response:
                    if response.is_redirect:
                        target = str(response.next_request.url) if response.next_request else response.headers.get("location", "")
                        host = urlparse(target).hostname or ""
                        if urlparse(target).scheme != "https" or not (host == "docs.google.com" or host.endswith(".googleusercontent.com")):
                            raise HTTPException(403, "Không có quyền truy cập công khai hoặc yêu cầu đăng nhập.")
                        url, params = target, None
                        continue
                    if response.status_code != 200 or "text/html" in response.headers.get("content-type", ""):
                        raise HTTPException(403, "Không đọc được trang tính. Kiểm tra quyền chia sẻ, gid và vùng dữ liệu.")
                    chunks = bytearray()
                    async for chunk in response.aiter_bytes():
                        chunks.extend(chunk)
                        if len(chunks) > 10 * 1024 * 1024:
                            raise HTTPException(413, "Dữ liệu vượt giới hạn 10 MB.")
                    if workbook:
                        if not chunks.startswith(b"PK\x03\x04"):
                            raise HTTPException(422, "Nguồn không trả về sổ tính XLSX hợp lệ.")
                        return {"xlsx": base64.b64encode(chunks).decode("ascii")}
                    try:
                        content = chunks.decode("utf-8-sig")
                        if content.lstrip().startswith("<"):
                            raise HTTPException(403, "Nguồn trả về trang HTML, không phải CSV.")
                        rows = csv.reader(io.StringIO(content))
                        for i, row in enumerate(rows):
                            if i > 50000 or len(row) > 150:
                                raise HTTPException(413, "Vượt giới hạn 50.000 dòng hoặc 150 cột.")
                    except (UnicodeDecodeError, csv.Error):
                        raise HTTPException(422, "Không đọc được nội dung CSV.")
                    return {"csv": content}
    except httpx.HTTPError:
        raise HTTPException(502, "Không kết nối được Google Sheets.")
    raise HTTPException(502, "Quá nhiều chuyển hướng từ Google.")

def valid_pairs(data):
    x, y = zip(*data.pairs)
    if not all(math.isfinite(v) for v in (*x, *y)) or len(set(x)) < 2 or len(set(y)) < 2:
        raise HTTPException(422, "Cần ít nhất 3 cặp hữu hạn và hai biến không hằng.")
    return x, y

def safe_result(values):
    return {k: (float(v) if isinstance(v, (int, float)) and math.isfinite(v) else None) for k, v in values.items()}

@app.post("/api/m2/correlation")
def correlation(data: PairInput):
    x, y = valid_pairs(data)
    r = stats.pearsonr(x, y)
    return safe_result({"n": len(x), "Pearson r": r.statistic, "p-value (hai phía)": r.pvalue})

@app.post("/api/m2/regression")
def regression(data: PairInput):
    x, y = valid_pairs(data)
    r = stats.linregress(x, y)
    return safe_result({"n": len(x), "Hệ số chặn": r.intercept, "Hệ số góc": r.slope, "R²": r.rvalue ** 2, "p-value (hệ số góc)": r.pvalue, "Sai số chuẩn hệ số góc": r.stderr})
