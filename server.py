"""Isolated judge rooms. Bearer capabilities grant only their room's seller access."""
import base64, hashlib, hmac, json, os, re, secrets, sqlite3, struct, time
from contextlib import contextmanager
from urllib import request, error
from urllib.parse import urlsplit

PG = os.getenv("DATABASE_URL")
LIMIT = 5_800_000
ORIGIN = "https://liwa-live.onrender.com"
import threading, reconstruction, community
def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()

@contextmanager
def database():
    if PG:
        import psycopg
        db = psycopg.connect(PG)
    else:
        db = sqlite3.connect(os.getenv("LIWA_DB","liwa.sqlite"), timeout=10)
    def sql(query, args=()):
        return db.execute(query.replace("?", "%s") if PG else query, args)
    try:
        sql("CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, owner TEXT, profile TEXT, state TEXT, created BIGINT)")
        sql("CREATE TABLE IF NOT EXISTS jobs(room TEXT PRIMARY KEY, signature TEXT, remote TEXT)")
        sql("CREATE TABLE IF NOT EXISTS shapes(room TEXT PRIMARY KEY, signature TEXT, started BIGINT, result TEXT)")
        sql("CREATE TABLE IF NOT EXISTS shape_attempts(id TEXT PRIMARY KEY, started BIGINT)")
        community.setup(sql)
        yield sql
        db.commit()
    finally:
        db.close()

def image_data(value):
    if not isinstance(value,str) or not re.fullmatch(r'data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+',value):raise ValueError("Use a JPEG, PNG or WebP photo.")
    data=base64.b64decode(value.split(",")[1],validate=True)
    if not (data.startswith(b'\xff\xd8\xff') or data.startswith(b'\x89PNG\r\n\x1a\n') or data[:4]==b'RIFF' and data[8:12]==b'WEBP'):raise ValueError("Invalid image header.")
    return value

def valid_profile(d):
    out={}
    for k,limit in [('name',70),('intro',400),('product',90),('description',350),('contact',280),('time',5)]:
        v=d.get(k,'')
        if not isinstance(v,str) or len(v)>limit:raise ValueError("Check "+k)
        out[k]=v.strip()
    if not all(out[k] for k in ['name','intro','product']) or not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',out['time']):raise ValueError("Add a seller, introduction, product and valid UAE time.")
    if out['contact'] and (urlsplit(out['contact']).scheme!='https' or not urlsplit(out['contact']).hostname):raise ValueError("Use an HTTPS contact link.")
    price=float(d.get('price',0))
    if not 0<=price<=100000:raise ValueError("Check the AED price.")
    out['price']=price
    if d.get('photo'):out['photo']=image_data(d['photo'])
    for model_key in ['glb','productGlb']:
        if not d.get(model_key):continue
        raw=base64.b64decode(d[model_key],validate=True)
        if len(raw)<20 or raw[:4]!=b'glTF' or struct.unpack_from('<II',raw,4)!=(2,len(raw)) or raw[16:20]!=b'JSON':raise ValueError("Choose a self-contained GLB 2.0 file.")
        obj=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
        if not obj.get('meshes') or any('uri' in e for k in ['images','buffers'] for e in obj.get(k,[])):raise ValueError("Embed textures and buffers in the GLB.")
        out[model_key]=d[model_key]
    return out

def build_shape(room,signature,photos):
    def progress(status,**extra):
        if status=='READY':
            valid_profile(dict(name='Test',intro='Test',product='Test',time='12:00',productGlb=extra['model']))
        with database() as sql:
            sql('UPDATE shapes SET result=? WHERE room=? AND signature=?',
                (json.dumps(dict(status=status,**extra)),room,signature))
    reconstruction.run(photos,progress)

def route(env):
    method=env['REQUEST_METHOD']; path=env['PATH_INFO'].rstrip('/'); origin=env.get('HTTP_ORIGIN','')
    if origin and origin!=ORIGIN and not re.fullmatch(r'http://(?:localhost|127\.0\.0\.1):\d+',origin):return 403,{}
    if method=='OPTIONS':return 200,{}
    if path=='/health':return 200,{'ready':True,'reconstruction':bool(os.getenv('HF_TOKEN'))}
    if method not in ['POST','GET']:return 405,{}
    size=int(env.get('CONTENT_LENGTH') or 0)
    if size>LIMIT:return 413,{'error':'Keep the combined photos and model below 4 MB.'}
    d=json.loads(env['wsgi.input'].read(size) or '{}')
    if not isinstance(d,dict):raise ValueError("Expected an object.")
    with database() as sql:
        if path=='/rooms' and method=='POST':
            if sql('SELECT count(*) FROM rooms').fetchone()[0]>=120:return 429,{'error':'Demo workspace capacity reached.'}
            if sql('SELECT count(*) FROM rooms WHERE created>?',(int(time.time())-3600,)).fetchone()[0]>=80:return 429,{'error':'Demo room limit reached. Try later.'}
            room=secrets.token_urlsafe(12);key=secrets.token_urlsafe(32)
            sql('INSERT INTO rooms VALUES(?,?,?,?,?)',(room,digest(key),'{}','Upcoming',int(time.time())))
            return 201,{'room':room,'key':key}
        match=re.fullmatch(r'/rooms/([A-Za-z0-9_-]{16})(?:/(profile|event|job|track|impact|poster|rotate|check|message|messages|reply))?',path)
        if not match:return 404,{}
        room,action=match.groups()
        row=sql('SELECT owner,profile,state FROM rooms WHERE id=?',(room,)).fetchone()
        if not row:return 404,{'error':'Room not found.'}
        if method=='GET' and not action:return 200,{'profile':json.loads(row[1]),'status':row[2]}
        owner=hmac.compare_digest(row[0],digest(env.get('HTTP_AUTHORIZATION','').removeprefix('Bearer ')))
        if action in ('track','impact','poster','rotate','check','message','messages','reply'):
            return community.handle(sql,room,action,method,d,owner,origin or ORIGIN)
        if not owner:return 403,{'error':'Only the seller who created this room can edit.'}
        if method=='POST' and action=='profile':
            sql('UPDATE rooms SET profile=? WHERE id=?',(json.dumps(valid_profile(d)),room));return 200,{'saved':True}
        if method=='POST' and action=='event' and d.get('status') in ('Live now','Upcoming','Finished'):
            if d['status']=='Upcoming':
                profile=json.loads(row[1]);profile['time']=d.get('time','')
                if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',profile['time']):raise ValueError("Select the new start time.")
                sql('UPDATE rooms SET state=?, profile=? WHERE id=?',(d['status'],json.dumps(profile),room))
            else:sql('UPDATE rooms SET state=? WHERE id=?',(d['status'],room))
            return 200,{'saved':True}
        if action!='job':return 405,{}
        if not os.getenv('HF_TOKEN'):return 503,{'error':'Hugging Face is awaiting activation.'}
        if method=='POST':
            if PG:sql('SELECT pg_advisory_xact_lock(819273)')
            else:sql('UPDATE shapes SET started=started WHERE 0=1')
        now=int(time.time())
        sql('DELETE FROM shapes WHERE started<?',(now-86400,))
        job=sql('SELECT signature,started,result FROM shapes WHERE room=?',(room,)).fetchone()
        result=json.loads(job[2]) if job else {'status':'EMPTY'}
        if job and now-job[1]>480 and result['status'] not in ('READY','FAILED'):
            result={'status':'FAILED','message':'Generation interrupted. You can retry.'}
        if method=='GET':return 200,result
        photos=d.get('photos')
        if d.get('consent') is not True or not isinstance(photos,list) or len(photos)!=4 or not photos[0] or sum(bool(v) for v in photos)<2:
            return 400,{'error':'Choose front and at least one other view, then confirm consent.'}
        for image in photos:
            if image is not None:image_data(image)
        signature=digest(json.dumps(photos))
        if job and result['status']!='FAILED':
            if signature==job[0]:return 200,result
            if result['status']!='READY':return 409,{'error':'A reconstruction is already running.'}
        if job and now-job[1]<60:return 429,{'error':'Wait one minute between attempts.'}
        sql('DELETE FROM shape_attempts WHERE started<?',(now-86400,))
        if sql('SELECT count(*) FROM shape_attempts').fetchone()[0]>=3:
            return 429,{'error':'Today’s free demo capacity is full. Try tomorrow.'}
        sql('INSERT INTO shape_attempts VALUES(?,?)',(secrets.token_hex(16),now))
        sql('INSERT INTO shapes VALUES(?,?,?,?) ON CONFLICT(room) DO UPDATE SET signature=excluded.signature,started=excluded.started,result=excluded.result',
            (room,signature,now,json.dumps({'status':'STARTING'})))
    threading.Thread(target=build_shape,args=(room,signature,photos),daemon=True).start()
    return 202,{'status':'STARTING'}

def app(env,start):
    try:code,payload=route(env)
    except (ValueError,TypeError,KeyError,struct.error):code,payload=400,{'error':'Invalid input. Check the time, photos, price and model.'}
    except Exception:code,payload=503,{'error':'Service unavailable. Check status before retrying a reconstruction.'}
    from http import HTTPStatus
    origin=env.get('HTTP_ORIGIN','');allowed=origin if origin==ORIGIN or re.fullmatch(r'http://(?:localhost|127\.0\.0\.1):\d+',origin) else ORIGIN
    start(f'{code} {HTTPStatus(code).phrase}',[('Content-Type','application/json'),('Cache-Control','no-store'),('Access-Control-Allow-Origin',allowed),('Vary','Origin'),('Access-Control-Allow-Headers','Content-Type, Authorization'),('Access-Control-Allow-Methods','POST, GET, OPTIONS')])
    return [json.dumps(payload).encode()]
