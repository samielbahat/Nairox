"""Convert the multi-resolution application icon to a Windows linker resource."""
from pathlib import Path
import struct
def resource(kind,index,payload):
    header=struct.pack('<IIHHHHIHHII',len(payload),32,65535,kind,65535,index,0,0x1030 if index else 0,1033 if index else 0,0,0)
    return header+payload+bytes((-len(payload))%4)
ico=Path('icon.ico').read_bytes()
group=ico[:6]
count=struct.unpack_from('<H',ico,4)[0]
out=resource(0,0,b'')
for i in range(count):
    row=ico[6+16*i:22+16*i]
    size,offset=struct.unpack_from('<II',row,8)
    group+=row[:12]+struct.pack('<H',i+1)
    out+=resource(3,i+1,ico[offset:offset+size])
Path('brand.res').write_bytes(out+resource(14,1,group))
