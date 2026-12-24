import base64,ctypes,sys
from ctypes import wintypes
class Blob(ctypes.Structure):
 _fields_=[('size',wintypes.DWORD),('data',ctypes.c_void_p)]
encode=sys.argv[1]=='protect'
v=sys.stdin.buffer.read()
if not encode:v=base64.b64decode(v)
source=ctypes.create_string_buffer(v)
a=Blob(len(v),ctypes.cast(source,ctypes.c_void_p));b=Blob()
api=ctypes.windll.crypt32.CryptProtectData if encode else ctypes.windll.crypt32.CryptUnprotectData
if not api(ctypes.byref(a),None,None,None,None,1,ctypes.byref(b)):raise OSError('DPAPI')
try:
 result=ctypes.string_at(b.data,b.size)
 sys.stdout.buffer.write(base64.b64encode(result) if encode else result)
finally:ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(b.data))
