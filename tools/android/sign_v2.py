# Signs an APK with APK Signature Scheme v2 (RSA 2048, SHA-256) in pure Python, no Android SDK or apksig needed.
# Android 7.0+ verifies v2; the app's minSdk is 26, so v2 alone is enough. The key is a PKCS#8 PEM private key and a
# PEM certificate (made once with --newkey; keep them, or later builds won't install over this one).
#   python3 sign_v2.py --newkey key.pem cert.pem           (once)
#   python3 sign_v2.py key.pem cert.pem in-unsigned.apk out-signed.apk
import hashlib, struct, sys, datetime
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding

def newkey(kp, cp):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Green County Development'), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Green County'), x509.NameAttribute(NameOID.COUNTRY_NAME, 'GB')])
    now = datetime.datetime(2026, 1, 1)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(x509.random_serial_number())
            .not_valid_before(now).not_valid_after(now + datetime.timedelta(days=10000)).sign(key, hashes.SHA256()))
    open(kp, 'wb').write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    open(cp, 'wb').write(cert.public_bytes(serialization.Encoding.PEM))

lp = b'<I'
def L(b): return struct.pack('<I', len(b)) + b

def eocd(data):
    i = data.rfind(b'PK\x05\x06', max(0, len(data) - 65557))
    assert i >= 0, 'no end of central directory'
    cd_size, cd_off = struct.unpack_from('<II', data, i + 12)
    return i, cd_off, cd_size

def digest(sections):
    chunks = []
    for sec in sections:
        for o in range(0, len(sec), 1 << 20):
            c = sec[o:o + (1 << 20)]
            chunks.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest())
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + b''.join(chunks)).digest()

def sign(kp, cp, src, dst):
    key = serialization.load_pem_private_key(open(kp, 'rb').read(), None)
    cert = x509.load_pem_x509_certificate(open(cp, 'rb').read())
    data = open(src, 'rb').read()
    ei, cd_off, cd_size = eocd(data)
    assert cd_off + cd_size == ei, 'unexpected data between central directory and its end record'
    assert data[cd_off - 16:cd_off] != b'APK Sig Block 42', 'already signed: give the unsigned APK'
    entries, cd, end = data[:cd_off], data[cd_off:ei], data[ei:]
    ALG = 0x0103   # RSASSA-PKCS1-v1_5 with SHA2-256
    dig = digest([entries, cd, end])
    signed = L(L(struct.pack('<I', ALG) + L(dig))) + L(L(cert.public_bytes(serialization.Encoding.DER))) + L(b'')
    sig = key.sign(signed, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = L(signed) + L(L(struct.pack('<I', ALG) + L(sig))) + L(pub)
    value = L(L(signer))
    pair = struct.pack('<Q', 4 + len(value)) + struct.pack('<I', 0x7109871a) + value
    size = len(pair) + 8 + 16
    block = struct.pack('<Q', size) + pair + struct.pack('<Q', size) + b'APK Sig Block 42'
    # the end record now points past the signing block
    new_end = bytearray(end); struct.pack_into('<I', new_end, 16, cd_off + len(block))
    open(dst, 'wb').write(entries + block + cd + bytes(new_end))

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--newkey': newkey(a[1], a[2])
    else: sign(*a)
