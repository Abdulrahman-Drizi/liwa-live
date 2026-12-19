from wsgiref.simple_server import make_server
from pathlib import Path
import sys,mimetypes,os
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from server import app
root=Path('site').resolve()
def demo(env,start):
    p=env['PATH_INFO']
    env.setdefault('HTTP_ORIGIN','http://'+env['HTTP_HOST'])
    if p.startswith('/rooms') or p=='/health':return app(env,start)
    file=(root/(p.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        start('404 Not Found',[]);return [b'']
    start('200 OK',[('Content-Type',mimetypes.guess_type(str(file))[0] or 'application/octet-stream')]);return [file.read_bytes()]
make_server('127.0.0.1',int(os.getenv('LIWA_PORT','8292')),demo).serve_forever()
