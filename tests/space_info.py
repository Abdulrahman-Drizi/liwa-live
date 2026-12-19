"""Inspect public Gradio schema without submitting a job or using a token."""
import json
from urllib.request import urlopen
url='https://tencent-hunyuan3d-2mv.hf.space'
for path in ['/gradio_api/info','/info']:
    try:
        with urlopen(url+path,timeout=18) as r:
            info=json.load(r)
        print('SCHEMA',path)
        for name,entry in info['named_endpoints'].items():
            print('ENDPOINT',name,[(p.get('parameter_name'),p.get('parameter_default')) for p in entry['parameters']], [p['component'] for p in entry['returns']])
        break
    except Exception as exc:print('SCHEMA',str(exc)[:100])
