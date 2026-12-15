"""Pack the supplied festival GLB without dropping scene nodes, materials or textures."""
from pathlib import Path
import gzip
import hashlib
import json
import struct
import sys

def canonical(value):
    return json.dumps(value, separators=(',', ':'), sort_keys=True)

def deduplicate(items, key):
    result, indices, mapping = [], {}, []
    for item in items:
        signature = key(item)
        if signature not in indices:
            indices[signature] = len(result)
            result.append(item)
        mapping.append(indices[signature])
    return result, mapping

def pack(source, target):
    data = source.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+length])
    payload = memoryview(data)[28+length:]
    binary = bytearray()
    def view_key(view):
        start = view.get('byteOffset', 0)
        content = payload[start:start+view['byteLength']]
        return (hashlib.sha256(content).digest(), view.get('byteStride'), view.get('target'))
    views, mapping = deduplicate(doc['bufferViews'], view_key)
    for view in views:
        offset = view.get('byteOffset', 0)
        view['byteOffset'] = len(binary)
        binary.extend(payload[offset:offset+view['byteLength']])
        binary.extend(bytes(-len(binary)%4))
    for item in doc['accessors']+doc['images']:
        item['bufferView'] = mapping[item['bufferView']]
    doc['bufferViews'] = views
    doc['accessors'], mapping = deduplicate(doc['accessors'], canonical)
    for mesh in doc['meshes']:
        for primitive in mesh['primitives']:
            primitive['attributes'] = {k:mapping[v] for k,v in primitive['attributes'].items()}
            if 'indices' in primitive:
                primitive['indices'] = mapping[primitive['indices']]
    doc['meshes'], mapping = deduplicate(doc['meshes'], canonical)
    for node in doc['nodes']:
        if 'mesh' in node:
            node['mesh'] = mapping[node['mesh']]
    doc['buffers'] = [{'byteLength':len(binary)}]
    meta = json.dumps(doc,separators=(',',':')).encode()
    meta += b' '*(-len(meta)%4)
    raw = struct.pack('<4sII',b'glTF',2,28+len(meta)+len(binary))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    encoded = gzip.compress(raw,mtime=0)
    target.mkdir(exist_ok=True)
    parts=[]
    for start in range(0,len(encoded),96000):
        name=f'part-{len(parts):02d}.bin'
        (target/name).write_bytes(encoded[start:start+96000])
        parts.append(name)
    (target/'manifest.json').write_text(json.dumps(parts))
    print(len(doc['nodes']), 'nodes;',len(doc['meshes']),'unique meshes;', len(encoded),'compressed bytes;',len(parts),'parts')

if __name__=='__main__':
    pack(Path(sys.argv[1]),Path('site/assets/full-map'))
