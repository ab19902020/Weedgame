"""Restore the signed 1.8.42 APK using the unmodified 1.8.41 dev-1 base."""
import sys,hashlib,zlib,zipfile,pathlib,struct
root=pathlib.Path(__file__).resolve().parent
target=pathlib.Path('Run-the-County-1.8.42-dev-9.apk')
def payload(z,info):
    z.fp.seek(info.header_offset+26)
    a,b=struct.unpack('<HH',z.fp.read(4))
    return info.header_offset+30+a+b
def encode(z,i,method):
    if method=='raw':
        z.fp.seek(payload(z,i))
        return z.fp.read(i.compress_size)
    c=zlib.compressobj(6,zlib.DEFLATED,-15)
    return c.compress(z.read(i))+c.flush()
def restore(base,output):
    expected=(root/'SHA256SUMS').read_text().split()[0]
    def records():
        data=zlib.decompress(b''.join(part.read_bytes() for part in sorted(root.glob('signed.delta.??'))))
        p=0
        with zipfile.ZipFile(base) as z:
            while p<len(data):
                kind=data[p];n=struct.unpack_from('<I',data,p+1)[0];p+=5
                buf=data[p:p+n];p+=n
                yield buf if kind==0 else encode(z,z.getinfo(buf.decode()),'raw' if kind==1 else 'deflate')
    h=hashlib.sha256()
    with output.open('xb') as f:
        for block in records():h.update(block);f.write(block)
    if h.hexdigest()!=expected:
        output.unlink()
        raise RuntimeError('APK checksum mismatch. Check the base file and use the original Python zlib version.')
    print('Verified',output,h.hexdigest())
if __name__=='__main__':restore(sys.argv[1],target)
