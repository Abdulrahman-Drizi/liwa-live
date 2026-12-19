"""Manual integration check. Uses only two renders of our public demo basket."""
import base64,json,time,sys
from urllib.request import urlopen,Request
from urllib.error import HTTPError
api='https://liwa-live-community-api.onrender.com'
def call(path,data=None,token=None):
    headers={'Content-Type':'application/json'}
    if token:headers['Authorization']='Bearer '+token
    req=Request(api+path,data=json.dumps(data).encode() if data is not None else None,headers=headers)
    try:
        with urlopen(req,timeout=120) as r:return json.load(r)
    except HTTPError as e:
        print('RESULT',e.code,e.read()[:150]);raise
assert call('/health')['reconstruction']
owner=call('/rooms',{})
path='/rooms/'+owner['room']+'/job'
views=['data:image/jpeg;base64,'+base64.b64encode(open(p,'rb').read()).decode() for p in sys.argv[1:]]
job=call(path,dict(photos=[views[0],None,views[1],None],consent=True),owner['key'])
for _ in range(90):
    print('RESULT',job['status'],job.get('message',''),flush=True)
    if job['status']=='FAILED':raise RuntimeError(job['message'])
    if job['status']=='READY':
        model=base64.b64decode(job['model'])
        assert model[:4]==b'glTF'
        print('RESULT GLB bytes',len(model))
        break
    time.sleep(5)
    job=call(path,token=owner['key'])
else:raise TimeoutError()
