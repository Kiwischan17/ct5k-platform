"""CT5K — SPI v1.0. Pure calculation layer; no Colab or UI dependencies."""
import json
import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import Holt

KEYS = ['sector_id','year']
METRICS = ['revenue','gva_real','profit_before_tax','labor']
COLUMNS = ['sector_id','sector_name','year',*METRICS]
RAW = {'scale':'revenue','growth':'cagr_pct','stability':'volatility_pp','profitability':'ros_pct','productivity':'productivity_million','market_outlook':'outlook_pct'}
DIMS = ['scale','growth','stability','efficiency','market_outlook']
LABELS = dict(zip(DIMS,['Quy mô','Tăng trưởng','Ổn định','Hiệu quả kinh tế','Triển vọng thị trường']))
PERCENTILES = [15,25,65,85,95]
LEVELS = ['Tiềm năng rất thấp','Tiềm năng thấp','Tiềm năng trung bình','Tiềm năng cao','Tiềm năng rất cao']


def validate_data(data):
    d = data.copy()
    d.columns = d.columns.astype(str).str.strip().str.lower()
    if d.columns.duplicated().any():
        raise ValueError('Tên cột bị trùng.')
    missing = set(COLUMNS)-set(d.columns)
    if missing: raise ValueError('Thiếu cột: '+', '.join(sorted(missing)))
    d = d[COLUMNS].copy()
    for k in ['sector_id','sector_name']:
        d[k] = d[k].astype('string').str.strip()
        if d[k].isna().any() or d[k].eq('').any(): raise ValueError(f'Cột {k} có giá trị trống.')
    d['sector_id'] = d['sector_id'].str.upper()
    if d['sector_name'].groupby(d['sector_id']).nunique().gt(1).any():
        raise ValueError('Một mã ngành có nhiều tên; chuẩn hóa tên trước khi ghép.')
    for k in ['year',*METRICS]:
        original = d[k].replace(r'^\s*$',np.nan,regex=True)
        n = pd.to_numeric(original,errors='coerce')
        if (original.notna() & n.isna()).any() or np.isinf(n).any():
            raise ValueError(f'Cột {k} có giá trị không phải số hữu hạn. Không dùng dấu phân cách hàng nghìn.')
        d[k] = n.astype(float)
    if d['year'].isna().any() or (d['year']%1 != 0).any() or not d['year'].between(1900,2100).all():
        raise ValueError('Năm phải là số nguyên 1900–2100.')
    d['year'] = d['year'].astype(int)
    if d.duplicated(KEYS).any(): raise ValueError('Trùng mã ngành – năm; không tự cộng hoặc lấy trung bình.')
    for k in ['revenue','gva_real','labor']:
        if d[k].lt(0).any(): raise ValueError(f'{k} âm; kiểm tra dữ liệu nguồn.')
    if d['sector_id'].nunique()<2: raise ValueError('Cần ít nhất hai ngành cùng cấp để đánh giá tương đối.')
    return d.sort_values(KEYS).reset_index(drop=True)


def merge_tables(tables):
    """Four long tables, each with sector_id, sector_name, year, its metric."""
    merged = None
    for metric in METRICS:
        if metric not in tables: raise ValueError(f'Thiếu bảng {metric}')
        t = tables[metric].copy()
        t.columns = t.columns.astype(str).str.strip().str.lower()
        need = ['sector_id','sector_name','year',metric]
        if not set(need).issubset(t.columns): raise ValueError(f'Bảng {metric} cần {need}')
        t = t[need].copy()
        t['sector_id'] = t['sector_id'].astype('string').str.strip().str.upper()
        t['sector_name'] = t['sector_name'].astype('string').str.strip()
        t['year'] = pd.to_numeric(t['year'],errors='raise')
        if t[KEYS+['sector_name']].isna().any().any() or t['sector_id'].eq('').any() or t['sector_name'].eq('').any(): raise ValueError(f'Khóa/tên ngành thiếu trong {metric}')
        if t.duplicated(KEYS).any(): raise ValueError(f'Trùng mã ngành – năm trong {metric}')
        if merged is None: merged = t
        else:
            merged = merged.merge(t,on=KEYS,how='outer',suffixes=('','_new'),validate='one_to_one')
            both = merged['sector_name'].notna() & merged['sector_name_new'].notna()
            if (merged.loc[both,'sector_name'] != merged.loc[both,'sector_name_new']).any(): raise ValueError('Tên ngành không nhất quán giữa các bảng.')
            merged['sector_name'] = merged['sector_name'].combine_first(merged.pop('sector_name_new'))
    return validate_data(merged)


def _holt(y):
    if np.all(np.asarray(y)==y[0]): return float(y[0])
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        fit = Holt(np.asarray(y,dtype=float),initialization_method='estimated').fit(optimized=True)
    pred = float(np.asarray(fit.forecast(1))[0])
    if not np.isfinite(pred) or pred<0: raise ValueError('Dự báo Holt không hợp lệ')
    return pred


def forecast_revenue(series, min_train=4, min_test=2):
    """One-step expanding-window MAE, same origins; ties favor Naïve."""
    y = np.asarray(series,dtype=float)
    out = dict(forecast_revenue=np.nan,forecast_model=None,mae_holt=np.nan,mae_naive=np.nan,validation_count=0,forecast_note='')
    if len(y)<min_train+min_test or not np.isfinite(y).all() or (y<0).any() or y[-1]<=0:
        out['forecast_note'] = f'Cần ít nhất {min_train+min_test} năm liên tục, doanh thu kỳ cuối dương.'
        return out
    naive_errors=[]; holt_errors=[]; holt_ok=True
    for j in range(min_train,len(y)):
        naive_errors.append(abs(y[j]-y[j-1]))
        try: holt_errors.append(abs(y[j]-_holt(y[:j])))
        except Exception: holt_ok=False
    out['mae_naive']=float(np.mean(naive_errors));out['validation_count']=len(naive_errors)
    if holt_ok: out['mae_holt']=float(np.mean(holt_errors))
    if holt_ok and out['mae_holt'] < out['mae_naive'] - 1e-9:
        try:
            out.update(forecast_revenue=_holt(y),forecast_model='Holt')
            return out
        except Exception: out['forecast_note']='Holt không hợp lệ khi fit toàn chuỗi; dùng Naïve.'
    elif not holt_ok: out['forecast_note']='Holt không hợp lệ ở ít nhất một mốc; dùng Naïve.'
    else: out['forecast_note']='Naïve có MAE thấp hơn hoặc bằng Holt; tăng trưởng dự báo 0%.'
    out.update(forecast_revenue=float(y[-1]),forecast_model='Naive')
    return out


def percentile_scoring(values, reverse=False):
    """P15/25/65/85/95, linear interpolation, ties use highest lower bound."""
    x = pd.Series(values,dtype=float); z=-x if reverse else x
    valid=z.dropna(); result=pd.Series(np.nan,index=x.index,dtype=float)
    metadata={'n':int(len(valid)),'reverse':reverse,'thresholds':None,'rule':'percentile'}
    if len(valid)<2:
        metadata['rule']='insufficient_reference'; return result,metadata
    q=np.percentile(valid,PERCENTILES,method='linear')
    metadata['thresholds']={f'P{p}':float(v) for p,v in zip(PERCENTILES,q)}
    if valid.nunique()==1:
        result.loc[valid.index]=50; metadata['rule']='all_equal_50'
    else: result.loc[valid.index]=np.searchsorted(q,valid.to_numpy(),side='right')*20
    return result,metadata


def classify_spi(score):
    return None if pd.isna(score) else LEVELS[min(int(score//20),4)]


def run_sector_scoring(data, start_year=None, evaluation_year=None, min_train=4,min_test=2):
    """Returns (sector result DataFrame, metadata). All values in agreed units."""
    if min_train<4 or min_test<2: raise ValueError('Cần ít nhất 4 năm huấn luyện và 2 mốc kiểm định.')
    d=validate_data(data)
    available=d.groupby('year')[METRICS].count().gt(0).all(axis=1)
    common=available[available].index.tolist()
    if not common: raise ValueError('Không có năm nào có đủ cả bốn loại dữ liệu trong tập dữ liệu.')
    T=int(max(common) if evaluation_year is None else evaluation_year)
    t0=int(d.year.min() if start_year is None else start_year)
    if T-t0<2 or T not in d.year.values or t0<d.year.min(): raise ValueError('Chọn khoảng năm hợp lệ, ít nhất 3 năm.')
    years=np.arange(t0,T+1); rows=[]
    for sid,g in d.groupby('sector_id',sort=True):
        name=g.sector_name.iloc[0]; h=g.set_index('year').reindex(years)
        last=h.loc[T]; rev=float(last.revenue); gva=float(last.gva_real); pbt=float(last.profit_before_tax); labor=float(last.labor)
        r={'sector_id':str(sid),'sector_name':str(name),'year':T,'revenue':rev,'gva_real':gva,'profit_before_tax':pbt,'labor':labor,'cagr_pct':np.nan,'volatility_pp':np.nan,'ros_pct':np.nan,'productivity_million':np.nan,'outlook_pct':np.nan}
        issues=[]; gv=h.gva_real.to_numpy(dtype=float)
        if np.isfinite(gv).all() and (gv>0).all():
            r['cagr_pct']=float(((gv[-1]/gv[0])**(1/(T-t0))-1)*100)
            r['volatility_pp']=float(np.std((gv[1:]/gv[:-1]-1)*100,ddof=1))
        else: issues.append('GVA thiếu năm hoặc không dương trong giai đoạn.')
        if np.isfinite(rev) and rev>0 and np.isfinite(pbt): r['ros_pct']=pbt/rev*100
        else: issues.append('Thiếu doanh thu dương hoặc lợi nhuận kỳ đánh giá.')
        if np.isfinite(gva) and gva>=0 and np.isfinite(labor) and labor>0: r['productivity_million']=gva/labor*1000
        else: issues.append('Thiếu GVA hợp lệ hoặc lao động dương kỳ đánh giá.')
        if not np.isfinite(rev): r['revenue']=np.nan
        f=forecast_revenue(h.revenue.to_numpy(dtype=float),min_train,min_test);r.update(f)
        if np.isfinite(f['forecast_revenue']) and rev>0: r['outlook_pct']=(f['forecast_revenue']/rev-1)*100
        else: issues.append('Chưa có dự báo doanh thu đủ điều kiện.')
        r['data_issues']=issues;rows.append(r)
    result=pd.DataFrame(rows); meta={}
    for key,col in RAW.items():
        result['score_'+key],meta[key]=percentile_scoring(result[col],reverse=(key=='stability'))
    result['score_efficiency']=(result.score_profitability+result.score_productivity)/2
    sc=['score_'+k for k in DIMS]
    result['spi']=result[sc].mean(axis=1,skipna=False)
    result['classification']=result.spi.map(classify_spi)
    result['rank']=result.spi.rank(ascending=False,method='min').astype('Int64')
    result['status']=np.where(result.spi.notna(),'complete','incomplete')
    result['strengths']=result.apply(lambda r:[LABELS[k] for k in DIMS if pd.notna(r['score_'+k]) and r['score_'+k]>=60],axis=1)
    result['weaknesses']=result.apply(lambda r:[LABELS[k] for k in DIMS if pd.notna(r['score_'+k]) and r['score_'+k]<=20],axis=1)
    result['warnings']=result.apply(lambda r:[msg for col,msg in [('cagr_pct','CAGR âm'),('profit_before_tax','Lợi nhuận trước thuế âm'),('outlook_pct','Doanh thu dự báo suy giảm')] if pd.notna(r[col]) and r[col]<0]+(['Naïve: triển vọng dự báo 0%'] if r.forecast_model=='Naive' else []),axis=1)
    result=result.sort_values(['rank','sector_id'],na_position='last').reset_index(drop=True)
    metadata=dict(algorithm_version='1.0.0',start_year=t0,evaluation_year=T,forecast_year=T+1,reference_sector_ids=sorted(d.sector_id.unique().tolist()),percentiles=meta,weights={k:0.2 for k in DIMS},forecast_validation={'min_train':min_train,'min_test':min_test,'method':'expanding_window_1_step_MAE'},units={'revenue':'tỷ đồng, giá hiện hành','gva_real':'tỷ đồng, cùng năm gốc','profit_before_tax':'tỷ đồng','labor':'người','productivity_million':'triệu đồng/người, giá so sánh','volatility_pp':'điểm phần trăm'},note='Điểm tương đối, không phải dự báo xác suất thành công. Mỗi chỉ tiêu dùng các ngành có dữ liệu hợp lệ; thiếu điểm không tính SPI.')
    return result,metadata


def export_payload(result,metadata):
    """JSON-compatible payload (missing -> null; not NaN)."""
    return {'metadata':metadata,'sectors':json.loads(result.to_json(orient='records',force_ascii=False,double_precision=12))}
