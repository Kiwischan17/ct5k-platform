"""Run CT5K SPI for a scope of comparable sectors supplied by the user."""
import base64
import json
from http.server import BaseHTTPRequestHandler
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile

import pandas as pd

from spi_engine import export_payload, run_sector_scoring
from spi_engine.input_data import load_uploaded, resolve_period


MAX_BODY_BYTES = 4_000_000
MAX_WORKBOOK_BYTES = 16_000_000
MAX_SECTOR_YEARS = 6_000
MAX_FORECAST_FITS = 1_200


def upload_files(items):
    if not isinstance(items, list) or len(items) not in (1, 4):
        raise ValueError('Chọn 1 tệp tổng hợp hoặc 4 tệp REV, GVA, PBT, L.')
    files = {}
    for item in items:
        if not isinstance(item, dict):
            raise ValueError('Thông tin tệp không hợp lệ.')
        name, encoded = item.get('name'), item.get('content')
        if not isinstance(name, str) or not isinstance(encoded, str) or name in files:
            raise ValueError('Tên tệp bị trùng hoặc nội dung tệp không hợp lệ.')
        suffix = Path(name).suffix.lower()
        if suffix not in {'.csv', '.xlsx'}:
            raise ValueError('Chỉ hỗ trợ tệp CSV hoặc XLSX.')
        content = base64.b64decode(encoded, validate=True)
        if suffix == '.xlsx':
            with ZipFile(BytesIO(content)) as workbook:
                if sum(entry.file_size for entry in workbook.infolist()) > MAX_WORKBOOK_BYTES:
                    raise ValueError('Tệp XLSX quá lớn sau khi giải nén. Hãy thu gọn bảng.')
                if 'xl/workbook.xml' not in workbook.namelist():
                    raise ValueError('Tệp XLSX không có cấu trúc bảng tính hợp lệ.')
        files[name] = content
    return files


def optional_year(value):
    if value is None:
        return None
    if type(value) is not int or not 1900 <= value <= 2100:
        raise ValueError('Năm phải là số nguyên từ 1900 đến 2100.')
    return value


def calculate(payload):
    if not isinstance(payload, dict):
        raise ValueError('Thông tin đánh giá không hợp lệ.')
    files = upload_files(payload.get('files'))
    labor_unit = payload.get('laborUnit', 'Nghìn người')
    if labor_unit not in ('Nghìn người', 'Người'):
        raise ValueError('Đơn vị lao động cần là Người hoặc Nghìn người.')
    data, audit = load_uploaded(files, labor_unit)
    if len(data) > MAX_SECTOR_YEARS:
        raise ValueError('Bảng quá lớn. Hãy chọn nhóm ngành và giai đoạn muốn đánh giá.')
    start, end = resolve_period(
        data, optional_year(payload.get('startYear')), optional_year(payload.get('evaluationYear')),
    )
    if data['sector_id'].nunique() * max(0, end - start - 2) > MAX_FORECAST_FITS:
        raise ValueError('Khoảng phân tích quá lớn. Hãy chọn giai đoạn hoặc nhóm ngành nhỏ hơn.')
    result, metadata = run_sector_scoring(data, start, end)
    metadata['data_type'] = 'user_uploaded_unverified'
    metadata['input_audit'] = json.loads(audit.to_json(orient='records', force_ascii=False))
    return export_payload(result, metadata)


class handler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False, allow_nan=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY_BYTES:
            self.send_json(413, {'error': 'Tổng dung lượng tệp tối đa là 2,8 MB.'})
            return
        try:
            payload = json.loads(self.rfile.read(length))
        except (ValueError, UnicodeError):
            self.send_json(400, {'error': 'Không đọc được nội dung yêu cầu.'})
            return
        try:
            result = calculate(payload)
        except (BadZipFile, UnicodeError, pd.errors.ParserError, KeyError, IndexError):
            self.send_json(422, {'error': 'Không đọc được bảng. Kiểm tra định dạng và nội dung tệp.'})
            return
        except ValueError as error:
            self.send_json(422, {'error': str(error)})
            return
        self.send_json(200, result)


if __name__ == '__main__':
    from http.server import ThreadingHTTPServer
    ThreadingHTTPServer(('127.0.0.1', 8783), handler).serve_forever()
