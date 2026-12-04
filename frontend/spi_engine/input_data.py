"""Input normalization from notebook cell 00.3, without Colab dependencies."""
import io
import re
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd

from . import KEYS, METRICS, merge_tables, validate_data

TOTAL_NAMES = {'tong so', 'tong cong', 'total'}

REFERENCE = {'A': 'Nông nghiệp, lâm nghiệp và thuỷ sản', 'B': 'Khai khoáng', 'C': 'Công nghiệp chế biến, chế tạo', 'D': 'Sản xuất và phân phối điện, khí đốt, nước nóng, hơi nước và điều hòa không khí', 'E': 'Cung cấp nước; hoạt động quản lý và xử lý rác thải, nước thải', 'F': 'Xây dựng', 'G': 'Bán buôn và bán lẻ; sửa chữa ô tô, mô tô, xe máy và xe có động cơ khác', 'H': 'Vận tải, kho bãi', 'I': 'Dịch vụ lưu trú và ăn uống', 'J': 'Thông tin và truyền thông', 'K': 'Hoạt động tài chính, ngân hàng và bảo hiểm', 'L': 'Hoạt động kinh doanh bất động sản', 'M': 'Hoạt động chuyên môn, khoa học và công nghệ', 'N': 'Hoạt động hành chính và dịch vụ hỗ trợ', 'P': 'Giáo dục và đào tạo', 'Q': 'Y tế và hoạt động trợ giúp xã hội', 'R': 'Nghệ thuật, vui chơi và giải trí', 'S': 'Hoạt động dịch vụ khác'}

def normalize_name(x):
    # Chỉ chuẩn hóa cách viết; không ghép gần đúng các ngành khác nhau.
    s=unicodedata.normalize('NFKD',str(x).casefold()).replace('đ','d')
    s=''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+',' ',s).strip()

NAME_TO_ID={normalize_name(v):k for k,v in REFERENCE.items()}

def year_label(x):
    s=str(x).strip()
    m=re.fullmatch(r'(?:Sơ bộ\s+)?((?:19|20)\d{2})(?:\.0)?',s,re.I)
    return int(m.group(1)) if m else None

def numeric_value(x):
    if pd.isna(x) or str(x).strip() in ('','..','...','—','-','NA','N/A'): return np.nan
    if isinstance(x,(int,float,np.number)): return float(x)
    # Không đoán dấu phân cách: dữ liệu Excel gốc chứa số thực dạng numeric.
    try: return float(str(x).strip())
    except ValueError: raise ValueError(f'Giá trị không phải số: {x!r}. Kiểm tra định dạng ô nguồn.')

def read_wide(name,content,metric,labor_unit):
    raw=pd.read_excel(io.BytesIO(content),header=None) if name.lower().endswith('.xlsx') else pd.read_csv(io.BytesIO(content),header=None,encoding='utf-8-sig')
    # Dòng tiêu đề là dòng chứa nhiều năm nhất, nhận cả "Sơ bộ 2025".
    candidates=[(sum(year_label(v) is not None for v in row),i) for i,row in raw.iterrows()]
    count,h=max(candidates,key=lambda a:a[0])
    if count<2: raise ValueError(f'{name}: không nhận diện được các cột năm.')
    ys={j:year_label(v) for j,v in enumerate(raw.iloc[h]) if year_label(v) is not None}
    if len(set(ys.values()))!=len(ys): raise ValueError(f'{name}: có năm trùng (có thể gồm nhiều phân tổ); chỉ giữ số lượng lao động.')
    # Nhận diện cột tên ngành bằng danh mục GVA, kể cả bảng PBT có cột mã nguồn.
    possible=[j for j in range(min(ys))]
    if not possible: raise ValueError(f'{name}: thiếu cột tên ngành.')
    matches={j:sum(normalize_name(v) in NAME_TO_ID for v in raw.iloc[h+1:,j]) for j in possible}
    j=max(matches,key=matches.get)
    if matches[j]==0: raise ValueError(f'{name}: không tìm thấy tên ngành cấp 1 phù hợp.')
    rows=[]; seen=set(); excluded=[]
    for _,r in raw.iloc[h+1:].iterrows():
        sid=NAME_TO_ID.get(normalize_name(r.iloc[j]))
        if not sid:
            if pd.notna(r.iloc[j]): excluded.append(str(r.iloc[j]))
            continue
        if sid in seen: raise ValueError(f'{name}: trùng ngành {sid}, kiểm tra phân tổ.')
        seen.add(sid)
        for col,y in ys.items():
            val=numeric_value(r.iloc[col])
            if metric=='labor' and labor_unit=='Nghìn người': val*=1000
            rows.append([sid,REFERENCE[sid],y,val])
    table=pd.DataFrame(rows,columns=['sector_id','sector_name','year',metric])
    return table,dict(file=name,metric=metric,format='Bảng ngang',sectors=len(seen),min_year=min(ys.values()),max_year=max(ys.values()),excluded_rows=len(excluded),missing_reference=', '.join(sorted(set(REFERENCE)-seen)) or 'Không')

def metric_from_name(name):
    s=normalize_name(Path(name).stem)
    if re.search(r'(^| )(rev|revenue)( |$)',s) or 'doanh thu' in s or 'dt thuan' in s: return 'revenue'
    if re.search(r'(^| )(pbt|profit before tax)( |$)',s) or 'loi nhuan' in s: return 'profit_before_tax'
    if re.search(r'(^| )gva( |$)',s) or 'gia tri tang them' in s: return 'gva_real'
    if re.search(r'(^| )(l|labor)( |$)',s) or 'lao dong' in s: return 'labor'
    raise ValueError(f'Không nhận ra loại dữ liệu của {name}. Đổi tên file bắt đầu bằng REV, GVA, PBT hoặc L.')

def read_standard(name,content):
    stream=io.BytesIO(content)
    if name.lower().endswith('.xlsx'): return pd.read_excel(stream,dtype={'sector_id':str})
    if name.lower().endswith('.csv'): return pd.read_csv(stream,dtype={'sector_id':str},encoding='utf-8-sig')
    raise ValueError('Chỉ hỗ trợ XLSX hoặc CSV.')

def load_uploaded(uploaded,labor_unit='Nghìn người'):
    if len(uploaded)==1:
        name,content=next(iter(uploaded.items())); d=validate_data(read_standard(name,content))
        d = validate_data(d[~d['sector_name'].map(normalize_name).isin(TOTAL_NAMES)])
        return d,pd.DataFrame([{'file':name,'format':'Bảng dài tổng hợp','sectors':d.sector_id.nunique()}])
    if len(uploaded)!=4: raise ValueError('Tải cùng lúc đúng 4 file riêng (REV, GVA, PBT, L), hoặc 1 file tổng hợp chuẩn hóa.')
    tables={}; audit=[]
    for name,content in uploaded.items():
        metric=metric_from_name(name)
        if metric in tables: raise ValueError(f'Trùng loại dữ liệu {metric}.')
        standard=read_standard(name,content)
        if {'sector_id','sector_name','year',metric}.issubset(standard.columns):
            t=standard[['sector_id','sector_name','year',metric]].copy(); info={'file':name,'metric':metric,'format':'Bảng dài','sectors':t.sector_id.nunique()}
        else: t,info=read_wide(name,content,metric,labor_unit)
        tables[metric]=t; audit.append(info)
    # Bảng ngang lấy đúng 18 ngành cấp 1; giữ các ngành thiếu dữ liệu bằng khung ngành-năm.
    if all(a['format']=='Bảng ngang' for a in audit):
        yrs=sorted(set().union(*(set(t.year) for t in tables.values())))
        frame=pd.DataFrame([(k,v,y) for k,v in REFERENCE.items() for y in yrs],columns=['sector_id','sector_name','year'])
        for metric,t in tables.items(): frame=frame.merge(t[['sector_id','year',metric]],on=KEYS,how='left',validate='one_to_one')
        data=validate_data(frame)
    else:
        tables = {key: table[~table['sector_name'].map(normalize_name).isin(TOTAL_NAMES)]
                  for key, table in tables.items()}
        data = merge_tables(tables)
    return data,pd.DataFrame(audit)

def resolve_period(data,start,end):
    # Chọn tự động dựa trên năm có ít nhất một ngành có đủ 4 biến, không lấp dữ liệu thiếu.
    complete=data.dropna(subset=METRICS)
    common=set(complete.year)
    if not common: raise ValueError('Không có ngành-năm đủ bốn biến.')
    T=int(end or max(common))
    if T not in common: raise ValueError('Năm đánh giá không có ngành đủ bốn biến.')
    t0=T
    while t0-1 in common: t0-=1
    return int(start or t0),T
