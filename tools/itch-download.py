#!/usr/bin/env python3
"""Download the free files of an itch.io asset page (name-your-price at $0).
usage: itch-download.py <game url> <out dir>
Follows itch's flow: page -> POST download_url -> download page -> POST file/<id> -> signed URL.
"""
import re, json, sys, os, urllib.request, urllib.parse, http.cookiejar
url, out = sys.argv[1].rstrip('/'), sys.argv[2]
os.makedirs(out, exist_ok=True)
cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
op.addheaders = [('User-Agent', 'Mozilla/5.0')]
html = op.open(url).read().decode()
csrf = re.search(r'name="csrf_token"\s+value="([^"]+)"', html).group(1)
data = urllib.parse.urlencode({'csrf_token': csrf}).encode()
dl = json.loads(op.open(urllib.request.Request(f'{url}/download_url', data=data)).read().decode())['url']
page = op.open(dl).read().decode()
for m in re.finditer(r'data-upload_id="(\d+)".*?<strong title="([^"]+)" class="name">.*?<span class="file_size"><span>([^<]+)</span>', page, re.S):
    uid, name, size = m.groups()
    j = json.loads(op.open(urllib.request.Request(f'{url}/file/{uid}?source=game_download', data=data)).read().decode())
    dest = os.path.join(out, name)
    urllib.request.urlretrieve(j['url'], dest)
    print(f'{name} ({size}) -> {dest} [{os.path.getsize(dest)} bytes]')
