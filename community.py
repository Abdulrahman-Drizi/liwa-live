"""Anonymous room activity and enquiry threads. Only aggregate activity leaves the API."""
import hashlib, hmac, re, secrets, time

def setup(sql):
    sql("CREATE TABLE IF NOT EXISTS stalls(room TEXT PRIMARY KEY,code TEXT)")
    sql("CREATE TABLE IF NOT EXISTS activity(room TEXT,visitor TEXT,kind TEXT,at_ms BIGINT,PRIMARY KEY(room,visitor,kind))")
    sql("CREATE TABLE IF NOT EXISTS threads(room TEXT,visitor TEXT,id TEXT PRIMARY KEY,body TEXT,reply TEXT,created BIGINT)")

def code_for(sql,room):
    sql("INSERT INTO stalls VALUES(?,?) ON CONFLICT(room) DO NOTHING",(room,secrets.token_hex(6)))
    return sql("SELECT code FROM stalls WHERE room=?",(room,)).fetchone()[0]

def qr_svg(url):
    import qrcode
    from qrcode.image.svg import SvgPathImage
    return qrcode.make(url,image_factory=SvgPathImage,box_size=6).to_string().decode()

def handle(sql,room,action,method,data,owner,origin):
    if action in ('impact','reply','poster','rotate'):
        if not owner:return 403,{'error':'Seller access required.'}
        if action=='impact' and method=='GET':
            stats=dict(sql("SELECT kind,count(*) FROM activity WHERE room=? GROUP BY kind",(room,)).fetchall())
            stats['linked']=sql("""SELECT count(*) FROM activity a JOIN activity b ON a.room=b.room AND a.visitor=b.visitor
              WHERE a.room=? AND a.kind='open' AND b.kind='scan' AND a.at_ms<b.at_ms""",(room,)).fetchone()[0]
            threads=sql("SELECT id,body,reply,created FROM threads WHERE room=? ORDER BY created DESC LIMIT 80",(room,)).fetchall()
            return 200,dict(stats=stats,threads=threads)
        if action in ('poster','rotate') and method==('POST' if action=='rotate' else 'GET'):
            code=code_for(sql,room)
            if action=='rotate':
                code=secrets.token_hex(6)
                sql("UPDATE stalls SET code=? WHERE room=?",(code,room))
            url=origin+'/?room='+room+'#check-'+code
            return 200,dict(code=code,url=url,svg=qr_svg(url))
        if action=='reply' and method=='POST':
            reply=str(data.get('reply','')).strip()
            if not 1<=len(reply)<=350:return 400,{'error':'Write a reply of up to 350 characters.'}
            if sql("UPDATE threads SET reply=? WHERE room=? AND id=?",(reply,room,str(data.get('id')))).rowcount:return 200,{'saved':True}
            return 404,{'error':'Message not found.'}
        return 405,{}
    if method!='POST':return 405,{}
    key=data.get('visitor','')
    if not isinstance(key,str) or not re.fullmatch('[a-f0-9]{40}',key):return 400,{'error':'Visitor session required.'}
    visitor=hashlib.sha256((room+key).encode()).hexdigest()
    if action=='messages':
        rows=sql("SELECT id,body,reply,created FROM threads WHERE room=? AND visitor=? ORDER BY created DESC",(room,visitor)).fetchall()
        return 200,dict(threads=rows)
    if owner:return 403,{'error':'Use the visitor link on another device.'}
    kind=data.get('kind')
    now=time.time_ns()//1000000
    def mark(k):
        sql("INSERT INTO activity VALUES(?,?,?,?) ON CONFLICT(room,visitor,kind) DO NOTHING",(room,visitor,k,now))
    if action=='check':
        code=str(data.get('code',''))
        if not re.fullmatch('[a-f0-9]{12}',code) or not hmac.compare_digest(code,code_for(sql,room)):
            return 403,{'error':'Invalid or expired booth code.'}
        mark('scan')
    elif action=='message':
        body=str(data.get('body','')).strip()
        if not 1<=len(body)<=350:return 400,{'error':'Write a question of up to 350 characters.'}
        if sql("SELECT count(*) FROM threads WHERE room=? AND visitor=?",(room,visitor)).fetchone()[0]>=10:
            return 429,{'error':'Demo message limit reached.'}
        sql("INSERT INTO threads VALUES(?,?,?,?,?,?)",(room,visitor,secrets.token_hex(12),body,'',now))
        mark('message')
        if data.get('souk') is True:mark('soukMessage')
    elif action=='track' and kind in ('pin','open','inspect','save','visit','demo','contact','route'):
        mark(kind)
    else:return 400,{'error':'Unknown action.'}
    return 200,{'saved':True}
