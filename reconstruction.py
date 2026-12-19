"""Hunyuan3D-2mv on a fixed Hugging Face Space. No paid endpoint or automatic resubmits."""
import base64
import json
import os
import secrets
import time
from urllib import request, error
from urllib.parse import quote

SPACE = "https://tencent-hunyuan3d-2mv.hf.space"
CALL = "/call/shape_generation"

class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

class JobError(Exception):
    pass

def send(path, body=None, mime="application/json"):
    headers={"Authorization":"Bearer "+os.environ["HF_TOKEN"],"Content-Type":mime}
    req=request.Request(SPACE+path,body,headers)
    return request.build_opener(NoRedirect()).open(req,timeout=75)

def upload(photos):
    boundary=secrets.token_hex(20)
    parts=[]
    for i,photo in enumerate(photos):
        if not photo:continue
        header,encoded=photo.split(",",1)
        mime=header[5:-7]
        name=f'view{i}.'+mime.split('/')[1]
        parts.extend([f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="{name}"\r\nContent-Type: {mime}\r\n\r\n'.encode(),
                      base64.b64decode(encoded,validate=True),b'\r\n'])
    parts.append(f'--{boundary}--\r\n'.encode())
    with send('/upload',b''.join(parts),'multipart/form-data; boundary='+boundary) as response:
        paths=iter(json.load(response))
    return [{'path':next(paths),'meta':{'_type':'gradio.FileData'}} if p else None for p in photos]

def predict(endpoint,data,progress):
    with send(endpoint,json.dumps({'data':data}).encode()) as response:
        event=json.load(response)['event_id']
    progress('QUEUED')
    end=time.monotonic()+300
    with send(endpoint+'/'+quote(event,safe='')) as stream:
        kind=''
        for line in stream:
            if time.monotonic()>end:break
            if line.startswith(b'event:'):kind=line[6:].strip()
            if not line.startswith(b'data:'):continue
            if kind==b'error':
                if b'quota' in line.lower():raise JobError('Free GPU quota exhausted. Try tomorrow.')
                raise JobError('Hugging Face could not build this shape. Check the free GPU quota or try clearer views.')
            if kind==b'complete':
                output=json.loads(line[5:])[0 if endpoint==CALL else 1]
                file=output.get('value',output)
                path=file['path']
                break
        else:raise JobError('The Space stopped responding. No result received.')
    if kind!=b'complete' or not path.endswith('.glb'):raise JobError('The Space timed out or returned no GLB.')
    return file

def download(file):
    path=file['path']
    with send('/file='+quote(path)) as response:
        raw=response.read(3000001)
    return raw

def generate(photos,progress):
    views=upload(photos)
    # front/back/left/right, turbo, compact resolution for mobile.
    file=predict(CALL,[None,None,*views,5,5.0,1234,80,True,8000,False],progress)
    progress('DOWNLOADING')
    raw=download(file)
    if len(raw)>3000000:
        # Re-export the same geometry without a second GPU generation.
        progress('SIMPLIFYING')
        file=predict('/call/on_export_click',[file,None,'glb',True,False,22000],progress)
        raw=download(file)
    if len(raw)>3000000:raise JobError('The simplified model still exceeds 3 MB.')
    return base64.b64encode(raw).decode()

def run(photos,progress):
    try:
        progress('UPLOADING')
        model=generate(photos,progress)
        progress('READY',model=model)
    except JobError as exc:progress('FAILED',message=str(exc))
    except error.HTTPError as exc:
        reason={401:'Check the Render HF_TOKEN.',403:'Check Space permissions or GPU quota.',
                429:'Free Space quota reached. Try later.',503:'The free Space is busy. Try later.'}
        progress('FAILED',message=f'Hugging Face HTTP {exc.code}. '+reason.get(exc.code,'Space request failed.'))
    except Exception as exc:
        progress('FAILED',message='No model received. Check the Space and try again later. '+type(exc).__name__)
