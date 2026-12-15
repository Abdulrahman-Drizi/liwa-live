"""Run the two-client API contract against a temporary database and restart the process."""
import base64
import json
from pathlib import Path
import os
import struct
import subprocess
import sys
import tempfile
import time
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

def triangle():
    positions = struct.pack('<9f', -1, 0, 0, 1, 0, 0, 0, 1, 0)
    doc = dict(asset={'version':'2.0'}, scene=0, scenes=[{'nodes':[0]}],
               nodes=[{'mesh':0}], meshes=[{'primitives':[{'attributes':{'POSITION':0}}]}],
               buffers=[{'byteLength':len(positions)}],
               bufferViews=[{'buffer':0,'byteLength':len(positions)}],
               accessors=[{'bufferView':0,'componentType':5126,'count':3,'type':'VEC3',
                           'min':[-1,0,0],'max':[1,1,0]}])
    metadata=json.dumps(doc).encode()
    metadata+=b' '*(-len(metadata)%4)
    chunks=struct.pack('<I4s',len(metadata),b'JSON')+metadata+struct.pack('<I4s',len(positions),b'BIN\0')+positions
    return struct.pack('<4sII',b'glTF',2,len(chunks)+12)+chunks

class TwoPhones(unittest.TestCase):
    def call(self, path, body=None, owner=False):
        headers={'Content-Type':'application/json'}
        if owner: headers['Authorization']='Bearer '+self.key
        request=Request('http://127.0.0.1:8293'+path, data=json.dumps(body).encode() if body is not None else None, headers=headers)
        try:
            with urlopen(request,timeout=4) as result:return result.status,json.load(result)
        except HTTPError as error:return error.code,json.load(error)
    def launch(self):
        self.proc=subprocess.Popen([sys.executable,'tests/serve.py'],env=self.env,stderr=subprocess.DEVNULL)
        for _ in range(100):
            if self.proc.poll() is not None:raise RuntimeError('Test server failed')
            try:
                if self.call('/health')[0]==200:return
            except OSError:time.sleep(.04)
        raise RuntimeError('Test server failed to start')
    def stop(self):
        self.proc.terminate()
        self.proc.wait(timeout=4)
    def test_room(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.env={**os.environ,'LIWA_DB':str(Path(tmp)/'db'),'LIWA_PORT':'8293'}
            for key in ('DATABASE_URL','MESHY_API_KEY','RECONSTRUCTION_APPROVAL'):self.env.pop(key,None)
            self.launch()
            try:
                code,created=self.call('/rooms',{})
                self.assertEqual(code,201)
                path='/rooms/'+created['room']
                self.key=created['key']
                self.assertEqual(self.call(path+'/event',{'status':'Live now'})[0],403)
                for state in ('Live now','Finished','Upcoming'):
                    self.assertEqual(self.call(path+'/event',{'status':state,'time':'18:45'},True)[0],200)
                    self.assertEqual(self.call(path)[1]['status'],state)
                profile=dict(name='Pilot loom',intro='Meet our artisan.',product='Woven basket',time='17:30',price=95)
                self.assertEqual(self.call(path+'/profile',profile,True)[0],200)
                model=base64.b64encode(triangle()).decode()
                self.assertEqual(self.call(path+'/profile',dict(profile,glb='YmFk'),True)[0],400)
                self.assertEqual(self.call(path+'/profile',dict(profile,glb=model),True)[0],200)
                self.assertEqual(self.call(path+'/job',{},True)[0],503)
                self.stop()
                self.launch()
                returned=self.call(path)[1]['profile']
                self.assertEqual(returned['glb'],model)
                self.assertEqual(returned['name'],profile['name'])
            finally:self.stop()
if __name__=='__main__':unittest.main()
