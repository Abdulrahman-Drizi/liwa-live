import io,json,tempfile,os,time,sys,unittest,base64
from pathlib import Path
from unittest.mock import patch
from test_rooms import triangle
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server

class Shapes(unittest.TestCase):
    def test_private_job(self):
        def call(path,data=None,key=''):
            body=json.dumps(data).encode() if data is not None else b''
            return server.route({'REQUEST_METHOD':'POST' if body else 'GET','PATH_INFO':path,
                'CONTENT_LENGTH':len(body),'wsgi.input':io.BytesIO(body),'HTTP_AUTHORIZATION':'Bearer '+key})
        model=base64.b64encode(triangle()).decode()
        with tempfile.TemporaryDirectory() as tmp,patch.object(server,'PG',None),patch.dict(os.environ,HF_TOKEN='test',LIWA_DB=tmp+'/db'),patch.object(server.reconstruction,'generate',return_value=model) as gen:
            owner=call('/rooms',{})[1]
            path='/rooms/'+owner['room']
            key=owner['key']
            photo='data:image/jpeg;base64,'+base64.b64encode(Path('site/assets/product.jpg').read_bytes()).decode()
            data={'photos':[photo,None,photo,None]}
            self.assertEqual(call(path+'/job',data,key)[0],400)
            data['consent']=True
            self.assertEqual(call(path+'/job',data)[0],403)
            self.assertEqual(call(path+'/job',data,key)[0],202)
            for i in range(50):
                result=call(path+'/job',None,key)[1]
                if result['status']=='READY':break
                time.sleep(.02)
            self.assertEqual(result['model'],model)
            self.assertEqual(call(path+'/job')[0],403)
            self.assertEqual(call(path)[1]['profile'],{})
            self.assertEqual(call(path+'/job',data,key)[1]['model'],model)
            gen.assert_called_once()
            profile=dict(name='Seller',product='Shape',intro='Demo',price=1,time='12:00',productGlb=model)
            self.assertEqual(call(path+'/profile',profile,key)[0],200)
            self.assertEqual(call(path)[1]['profile']['productGlb'],model)

if __name__=='__main__':unittest.main()
