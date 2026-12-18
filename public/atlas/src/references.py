"""Optional reference retrieval for local study. Keep downloads out of releases."""
from pathlib import Path
import urllib.request as http, re
root=Path(__file__).resolve().parents[1]
cache=root/'private-study'
cache.mkdir(exist_ok=True)
for label,url in re.findall(r'\[([^\]]+)\]\((https://[^)]+\.pdf)(?:#page=\d+)?\)',(root/'docs/Evidence.md').read_text()):
 out=cache/(re.sub('[^A-Za-z0-9]+','-',label)+'.pdf')
 if out.exists():continue
 try:
  with http.urlopen(url,timeout=60) as f:
   blob=f.read(80000000)
  if not blob.startswith(b'%PDF') or b'%%EOF' not in blob[-2048:]:raise ValueError('check source manually')
  out.write_bytes(blob);print(out.name)
 except Exception as e:print(label,str(e),url)
