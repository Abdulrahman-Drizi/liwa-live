import os,sys,tempfile,unittest,io,json,time
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server

class Community(unittest.TestCase):
    def test_journey(self):
        def call(path,data=None,key=''):
            body=json.dumps(data).encode() if data is not None else b''
            return server.route({'REQUEST_METHOD':'POST' if body else 'GET','PATH_INFO':path,
                'CONTENT_LENGTH':len(body),'wsgi.input':io.BytesIO(body),'HTTP_AUTHORIZATION':'Bearer '+key})
        with tempfile.TemporaryDirectory() as tmp,patch.object(server,'PG',None),patch.dict(os.environ,LIWA_DB=tmp+'/db'):
            host=call('/rooms',{})[1]
            key=host['key']
            root='/rooms/'+host['room']+'/'
            v=dict(visitor='a'*40)
            self.assertEqual(call(root+'impact')[0],403)
            self.assertEqual(call(root+'poster')[0],403)
            self.assertEqual(call(root+'track',dict(v,kind='scan'))[0],400)
            for _ in range(2):self.assertEqual(call(root+'track',dict(v,kind='open'))[0],200)
            time.sleep(.01)
            code=server.community.code_for
            with server.database() as sql:old=code(sql,host['room'])
            self.assertEqual(call(root+'check',dict(v,code='bad'))[0],403)
            for _ in range(2):self.assertEqual(call(root+'check',dict(v,code=old))[0],200)
            self.assertEqual(call(root+'message',dict(v,body='Available?',souk=True))[0],200)
            data=call(root+'impact',key=key)[1]
            self.assertEqual(data['stats'],dict(open=1,scan=1,linked=1,message=1,soukMessage=1))
            reply=dict(id=data['threads'][0][0],reply='Yes')
            self.assertEqual(call(root+'reply',reply)[0],403)
            self.assertEqual(call(root+'reply',reply,key)[0],200)
            self.assertEqual(call(root+'messages',v)[1]['threads'][0][2],'Yes')
            self.assertEqual(call(root+'messages',dict(visitor='b'*40))[1]['threads'],[])
            if __import__('importlib.util').util.find_spec('qrcode'):
                self.assertIn('<svg',call(root+'poster',key=key)[1]['svg'])
                self.assertEqual(call(root+'rotate',{},key)[0],200)
                self.assertEqual(call(root+'check',dict(v,code=old))[0],403)

if __name__=='__main__':unittest.main()
