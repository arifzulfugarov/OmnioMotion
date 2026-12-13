import os,sys,asyncio,getpass,zipfile,tempfile,io,time,json,urllib.request
from pathlib import Path
NAME='omniomotion-lesson'
startup="""import time,os
while not os.path.isfile('/lesson/ready'): time.sleep(.5)
os.chdir('/lesson')
os.execvp('python',['python','app.py'])"""
install="""import zipfile,pathlib
zipfile.ZipFile('/lesson.zip').extractall('/lesson')
pathlib.Path('/lesson/ready').touch()"""
def bundle():
    if Path(sys.argv[0]).is_dir():return (Path(sys.argv[0])/"lesson.zip").read_bytes()
    with zipfile.ZipFile(sys.argv[0]) as z:
        return z.read('lesson.zip')
def check(url):
    for i in range(25):
        try:
            with urllib.request.urlopen(url+'/api/demo',timeout=5) as r:
                if json.load(r)['cues']:return True
        except Exception:pass
        time.sleep(1)
    return False
async def main():
    import boxlite
    key=os.getenv('BOXLITE_API_KEY') or getpass.getpass('BoxLite Cloud API key (hidden): ').strip()
    if not key:sys.exit('Missing key')
    rt=boxlite.Boxlite.rest(boxlite.BoxliteRestOptions(url='https://api.boxlite.ai',credential=boxlite.ApiKeyCredential(key)))
    try:
        box=await rt.get(NAME)
        if box is None:
            box=await rt.create(boxlite.BoxOptions(image='python:3.12-slim',auto_stop=0,auto_delete=0,detach=True,
                entrypoint=['python'],cmd=['-c',startup],
                network=boxlite.NetworkSpec(inbound=boxlite.InboundNetworkSpec(mode='enabled'),
                outbound=boxlite.OutboundNetworkSpec(mode='enabled'))),name=NAME)
        print('Box',box.id,'will consume resources until stopped. Remove it after judging.')
        await box.start()
        tunnel=await box.network.tunnel(('127.0.0.1',8080))
        url=tunnel.uri().rstrip('/')
        print('Preview URL',url)
        if not url.startswith('https://'):raise RuntimeError('Expected HTTPS')
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'lesson.zip'
            with zipfile.ZipFile(io.BytesIO(bundle())) as source,zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as out:
                for f in source.namelist():
                    data=source.read(f)
                    if f=='agent-card.json':data=data.replace(b'REPLACE_WITH_PUBLIC_URL',url.encode())
                    out.writestr(f,data)
            await box.copy_in(str(path),'/lesson.zip')
        p=await box.exec('python',args=['-c',install])
        async def collect(stream):return ''.join([s async for s in stream])
        _,err,res=await asyncio.gather(collect(p.stdout()),collect(p.stderr()),p.wait())
        if res.exit_code:raise RuntimeError(err)
        if not check(url):sys.exit('Demo check failed. Inspect the box logs in BoxLite Cloud before sharing.')
        print('Verified demo URL:',url)
    finally:rt.close()
if __name__=='__main__':asyncio.run(main())
